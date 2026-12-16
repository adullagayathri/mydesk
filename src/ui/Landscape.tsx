// A layered, evergreen valley. Reuse the same silhouettes across the ridges.
export function Landscape() {
  return <svg className="valley" viewBox="0 0 1440 380" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <path id="fir" d="M0 0L-6 20L-3 19L-10 34L-6 33L-14 50L-8 48L-18 66L-11 64L-21 85L-2 81V100H2V81L21 85L11 64L18 66L8 48L14 50L6 33L10 34L3 19L6 20Z"/>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" stitchTiles="stitch"/></filter>
      <clipPath id="land"><path d="M0 108 Q120 76 245 151 T600 225 L1000 180 Q1240 82 1440 135V380H0Z"/></clipPath>
    </defs>
    <circle cx="1190" cy="123" r="57" fill="#f7d49a"/>
    <g stroke="#526d5e" strokeWidth="2" fill="none" strokeLinecap="round">
      <path d="M173 79q10 -2 16 5q3 -10 14 -12M219 51q8 0 12 5q4 -8 12 -8M242 96q6 -1 10 3q2 -6 10 -7"/>
    </g>
    <g clipPath="url(#land)">
      <rect width="1440" height="380" fill="#e4e8d6"/>
      <path fill="#c9d9c7" d="M0 167Q145 92 320 192T690 253Q910 230 1090 165T1440 192V380H0Z"/>
      <path fill="#aec6b4" d="M0 138Q130 157 314 245T730 279Q980 292 1150 222T1440 150V380H0Z"/>
    </g>
    {[0,1,2].map(layer => {
      const points = Array.from({length: 201}, (_, i) => {
        const x = i * 7.2
        const y = 186 + layer * 55 + (125 - 10 * layer) * Math.sin(i * Math.PI / 200) + 16 * Math.sin(i * .057 + layer * 2)
        return {x,y}
      })
      return <g key={layer} fill={['#8eaf9c','#5e8977','#285c50'][layer]}>
        <polygon points={'0,410 ' + points.map(({x,y}) => x + ',' + y).join(' ') + ' 1440,410'}/>
        {points.map(({x,y}, i) => {
          const h = (18 + layer * 29) * (.38 + .65 * Math.sin(i * 37 + layer) ** 2) * (1 - Math.sin(i * Math.PI / 200))
          return <use key={i} href="#fir" transform={'translate('+x+' '+(y-h*.8)+') scale('+h/100+')'}/>
        })}
      </g>
    })}
    <rect width="1440" height="380" clipPath="url(#land)" filter="url(#grain)" opacity=".11"/>
  </svg>
}
