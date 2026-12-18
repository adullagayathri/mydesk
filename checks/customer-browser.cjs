// Run after the customer tests and production build, using a fresh private folder.
const {chromium} = require('playwright-core')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {MYDESK_CSV:file, MYDESK_PRIVATE_DIR:dir} = process.env
assert(file && dir, 'Set MYDESK_CSV and MYDESK_PRIVATE_DIR')
const output = fs.mkdtempSync(path.join(dir,'chrome-'))
const origin = 'http://127.0.0.1:4175'
async function check(browser,date) {
  const {reviews,drafts} = JSON.parse(fs.readFileSync(path.join(dir,date+'-actual.json')))
  const p = await browser.newPage({permissions:['clipboard-read','clipboard-write'],
    reducedMotion:'reduce', viewport:{width:1360,height:900}})
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', e=>errors.push(e.message))
  const button = name=>p.getByRole('button',{name,exact:typeof name==='string'})
  const shot = async (name,loc)=>loc.screenshot({path:path.join(output,date+'-'+name+'.png')})
  await p.goto(origin)
  await p.locator('input[type=date]').fill(date)
  await p.locator('input[type=file]').setInputFiles(file)
  await p.locator('#receipt').waitFor()
  const receipt = await p.locator('#receipt p').first().innerText()
  console.log(date,receipt)
  await shot('receipt',p.locator('#receipt'))
  const baseReady = date==='2026-11-30' ? 18 : 24
  const baseWaiting = date==='2026-11-30' ? 5 : 9
  async function checkProgress(state, ready, waiting, done) {
    const tracker = p.locator('.progress')
    assert.deepEqual(await tracker.locator('p').allInnerTexts(), [
      done+' of '+(baseReady+baseWaiting)+' follow-ups reviewed',
      ready+' ready for drafts\n'+waiting+' awaiting a manager',
    ])
    assert.equal(ready+waiting+done,baseReady+baseWaiting)
    assert.equal(await p.locator('.stats strong').first().innerText(),String(ready))
    assert.equal(await p.locator('#receipt p').first().innerText(),receipt)
    assert((await p.locator('#receipt').innerText()).includes((ready+waiting)+' pending ('+waiting+' without a manager)'))
    await shot('progress-'+state,tracker)
    console.log(state,{ready,waiting,done})
  }
  await checkProgress('initial',baseReady,baseWaiting,0)
  async function checkCounts(assigned) {
    const counts = await p.locator('.stats strong').allTextContents()
    assert.equal(counts.reduce((sum,x)=>sum+Number(x),0),44)
    const groups = await p.locator('.warningSummary span').allTextContents()
    assert.deepEqual(groups,assigned ? ['Needs follow-up 1','Unassigned 8','Verification 1'] :
      ['Unassigned 9','Verification 1'])
    assert(await button(/View 10 applications with warnings/).isVisible())
    const due = date==='2026-11-30'?5:9
    assert((await p.locator('#receipt').innerText()).includes('('+ (due-Number(assigned)) +' without a manager)'))
    await shot(assigned?'counts-assigned':'counts',p.locator('.applicationCounts'))
  }
  await checkCounts(false)
  await p.setViewportSize({width:375,height:812})
  await shot('counts-mobile',p.locator('.applicationCounts'))
  await p.setViewportSize({width:1360,height:900})
  const filter = p.getByLabel('Filter applications')
  const cards = p.locator('#records details')
  for (const key of ['Follow-up','Within','Closed','Unassigned','Reviewed','Verification','Warnings']) {
    if (key==='Warnings') await button(/View 10 applications with warnings/).click()
    else await filter.selectOption(key)
    const expected = reviews.filter(v=>key==='Warnings'?v.application.warnings.length:v.outcome===key)
    assert.equal(await cards.count(),expected.length)
    if(key==='Verification' || key==='Unassigned') {
      await shot(key+'-collapsed',p.locator('#records'))
      await p.setViewportSize({width:375,height:812})
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await shot(key+'-mobile',p.locator('#records'))
      await p.setViewportSize({width:1360,height:900})
    }
    for (const [i,v] of expected.entries()) {
      const card = cards.nth(i)
      const summary = card.locator('summary')
      if (key !== 'Warnings') assert.equal(await card.evaluate(el=>el.open),false)
      const hint = summary.locator('.draftGuidance')
      if (v.outcome === 'Follow-up') assert.equal(await hint.count(),0)
      else {
        assert(await hint.isVisible())
        const guidance = await hint.innerText()
        if (v.outcome === 'Verification') {
          for (const reason of v.application.reasons) assert(guidance.includes(reason))
          assert(guidance.includes('Expand to resolve only if you know the details.'))
          const history = hint.locator('.stageHistory')
          if (v.application.sources.some(s=>s.sourceRow===5)) {
            assert.equal(await history.innerText(),'17 Nov 2026 · Interview Scheduled → 28 Nov 2026 · New candidate')
          } else if (v.application.sources.some(s=>s.sourceRow===24)) {
            assert.equal(await history.innerText(),'24 Nov 2026 · Offer Sent → 30 Nov 2026 · New candidate')
          } else assert.equal(await history.count(),0)
          if (v.application.sources.some(row => row.sourceRow === 44)) {
            assert(guidance.includes('Missing status date.'))
            assert(guidance.includes('Missing hiring manager.'))
          }
        }
        if (v.outcome === 'Closed') assert(guidance.includes('No follow-up needed'))
        if (v.outcome === 'Unassigned') assert(guidance.includes('assign a manager'))
        if (v.outcome === 'Within' || (v.outcome === 'Unassigned' && !v.needsFollowUp))
          assert(guidance.includes('Recheck on day '))
      }
      if (!await card.evaluate(el=>el.open))
        await card.locator('summary').click()
      const text = await card.innerText()
      const a = v.application
      for (const message of [...a.reasons,...a.warnings]) assert(text.includes(message))
      assert.deepEqual(await card.locator('.source b').allInnerTexts(),a.sources.map(s=>'Source row '+s.sourceRow))
      if(key==='Unassigned') assert(text.includes(v.needsFollowUp?'Needs follow-up.':'Within timeframe.'))
      if(key==='Verification' && [5,44].includes(a.sources[0].sourceRow))
        await shot('case-'+a.sources[0].sourceRow,card)
    }
    console.log(key,expected.length,'expanded and checked')
  }
  for(const [i,d] of drafts.entries()){
    await p.locator('aside button').filter({hasText:d.manager}).click()
    for(const [label,kind,value] of [['Subject','subject',d.subject],['Email body','email',d.body]]){
      assert.equal(await p.getByLabel(label).inputValue(),value)
      await button('Copy '+kind).click()
      await p.getByText(kind==='email'?'Email copied':'Subject copied',{exact:true}).waitFor()
      assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),value)
    }
    await shot('manager-'+i,p.locator('#briefings'))
  }
  const pending = p.waitForEvent('download')
  await button('Download all drafts').click()
  const download = await pending
  const dest = path.join(output,date+'-drafts.txt')
  await download.saveAs(dest)
  assert.equal(fs.readFileSync(dest,'utf8'),drafts.map(d=>'Manager: '+d.manager+'\nSubject: '+d.subject+'\n\n'+d.body).join('\n\n------------------------\n\n'))
  console.log('Both subjects, bodies, clipboard and download match')
  await filter.selectOption('Unassigned')
  const target = reviews.find(v=>v.outcome==='Unassigned' && v.needsFollowUp).application.selected
  const card = cards.filter({hasText:'Selected row '+target.sourceRow}).first()
  if(!await card.evaluate(el=>el.open)) await card.locator('summary').click()
  await card.locator('input[list]').fill('Session Test')
  await card.getByText('Assign manager',{exact:true}).click()
  assert.equal(await cards.count(),8)
  await p.locator('aside button').filter({hasText:'Session Test'}).click()
  assert((await p.getByLabel('Email body').inputValue()).includes(target.name+' — '+target.jobTitle))
  assert.equal(await p.locator('#receipt p').first().innerText(),receipt)
  await checkCounts(true)
  await shot('assignment',p.locator('#briefings'))
  await checkProgress('assigned',baseReady+1,baseWaiting-1,0)
  async function openTarget(category) {
    await filter.selectOption(category)
    const record = cards.filter({has:p.getByText('Source row '+target.sourceRow,{exact:true})})
    if(!await record.evaluate(el=>el.open)) await record.locator('summary').click()
    return record
  }
  const assigned = await openTarget('Follow-up')
  await assigned.locator('select').selectOption('Candidate already contacted')
  await assigned.getByText('Mark reviewed',{exact:true}).click()
  await checkProgress('reviewed',baseReady,baseWaiting-1,1)
  const reviewed = await openTarget('Reviewed')
  await reviewed.getByText('Reopen follow-up',{exact:true}).click()
  await checkProgress('reopened',baseReady+1,baseWaiting-1,0)
  const reopened = await openTarget('Follow-up')
  await reopened.getByText('Undo assignment',{exact:true}).click()
  await checkProgress('restored',baseReady,baseWaiting,0)
  assert.deepEqual(errors,[])
  console.log('Session assignment checked for record',target.sourceRow,'receipt unchanged, no page errors')
  await p.close()
}
;(async()=>{
  const {preview} = await import('vite')
  const server = await preview({preview:{host:'127.0.0.1',port:4175,strictPort:true}})
  let browser
  try {
    browser = await chromium.launch({channel:'chrome',headless:true})
    console.log('Chrome',browser.version(),output)
    for(const date of ['2026-11-30','2026-12-18']) await check(browser,date)
  } finally {await browser?.close(); server.httpServer.close()}
})()
