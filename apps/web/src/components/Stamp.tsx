// 인주로 찍은 도장. 맞혔을 때와 끝냈을 때만 찍는다 (DESIGN.md Components 도장). 뜻은 늘 옆의 글자(맞음, 완료)가 말하므로 낭독기에는 읽히지 않는다.
// slam이면 찍히는 움직임이 한 번 나온다. 크기는 쓰는 자리의 CSS가 정한다.
export function Stamp({ word, slam = false, className = '' }: { word: string; slam?: boolean; className?: string }) {
  const long = word.length > 2
  return (
    <svg aria-hidden viewBox="0 0 200 200" className={`stamp ${slam ? 'slam' : ''} ${className}`}>
      <g filter="url(#ink)">
        <circle cx="100" cy="100" r="91" fill="none" stroke="currentColor" strokeWidth="10" />
        <circle cx="100" cy="100" r="79" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <text x="98" y={long ? 119 : 128} fontSize={long ? 54 : 80}>
          {word}
        </text>
      </g>
    </svg>
  )
}

// 인주가 고르게 묻지 않은 자국. 도장마다 같은 필터를 쓴다 (layout이 한 번 그린다).
export function InkFilter() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="4" seed="8" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" result="d" />
        <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -15 11.4" result="m" />
        <feComposite in="d" in2="m" operator="in" />
      </filter>
    </svg>
  )
}
