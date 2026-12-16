export function Mark() {
  return <svg aria-hidden="true" className="mark" viewBox="0 0 48 48">
    {Array.from({length: 6}, (_, i) => <rect key={i} x="20.6" y="1" width="6.8" height="46" rx="1" fill="currentColor" transform={'rotate('+i*30+' 24 24)'}/>)}
  </svg>
}

export function Flight() {
  return <svg aria-hidden="true" className="flight" viewBox="0 0 390 174" fill="none">
    <path className="trail" d="M7 121C87 169 201 115 159 66C115 17 52 158 200 145Q244 142 298 74" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="6 8"/>
    <g className="plane" stroke="#203598" strokeWidth="2.4" strokeLinejoin="round">
      <path fill="#3453CE" d="M236 47L374 9L320 119L290 80L267 99L271 65Z"/>
      <path fill="#DCE5FF" d="M236 47L374 9L271 65Z"/>
      <path fill="#F9F7EF" d="M271 65L374 9L284 76L267 99Z"/>
      <path fill="#203598" d="M267 99L284 76L292 86Z"/>
      <path d="M284 76L320 119"/>
    </g>
    <path d="M202 23q1 14 13 15q-12 1 -13 16q-2 -15 -14 -16q12 -1 14 -15M349 129q2 10 10 11q-8 1 -10 11q-1 -10 -10 -11q9 -1 10 -11" fill="currentColor"/>
    <circle cx="218" cy="16" r="3" fill="#3453CE"/>
  </svg>
}

export function Folder() {
  return <svg aria-hidden="true" className="folder" viewBox="0 0 220 155">
    <ellipse cx="113" cy="140" rx="79" ry="7" fill="#203598" opacity=".12"/>
    <g stroke="#203598" strokeWidth="2.4" strokeLinejoin="round">
      <path fill="#203598" d="M52 128L32 43Q31 35 40 34L83 29L98 41L166 35Q174 34 175 42L183 121Z"/>
      <g className="sheetArt">
        <path fill="#F8DE85" d="M57 33L135 10L164 94L79 116Z"/>
        <g transform="rotate(9 120 70)">
          <rect x="85" y="16" width="83" height="98" rx="5" fill="#fffef9"/>
          <path d="M96 34H129M96 43H153M96 53H148M96 63H140" strokeLinecap="round"/>
        </g>
      </g>
      <path d="M50 132L45 77Q44 70 53 69L103 67L117 55L185 51Q194 50 193 59L183 125Q182 133 173 133L60 140Q51 140 50 132Z" fill="#3453CE"/>
      <path d="M51 75L104 72L119 60L186 56" stroke="#7995ff" fill="none"/>
      <g transform="rotate(-5 117 99)">
        <circle cx="117" cy="99" r="22" fill="#F9F7EF"/>
        <path d="M117 111V88M107 98L117 88L127 98" strokeWidth="3.5" strokeLinecap="round" fill="none"/>
      </g>
    </g>
    <path d="M23 64q1 17 16 19q-15 1 -16 19q-2 -18 -16 -19q14 -2 16 -19M192 11q1 12 11 13q-10 2 -11 13q-2 -11 -11 -13q10 -1 11 -13" fill="#203598"/>
    <path d="M53 22L47 12M64 20L65 7M41 27L30 23" stroke="#203598" strokeWidth="3" strokeLinecap="round"/>
  </svg>
}

export function Fan() {
  return <svg className="fan" aria-hidden="true" viewBox="0 0 170 148">
    {['#203598','#3453CE','#DCE5FF','#F9F7EF'].map((color,i) =>
      <g key={color} fill={color} stroke="#203598" strokeWidth="2" transform={'rotate('+(i*17-34)+' 88 137)'}>
        <rect x="52" y="14" width="85" height="120" rx="8"/>
        <circle cx="74" cy="40" r="10" fill="#F8DE85"/>
        <path d="M92 36H124M92 44H115M65 66H124M65 77H120M65 88H109" strokeLinecap="round"/>
      </g>)}
  </svg>
}
