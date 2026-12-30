// 로고 NUNTing. NUN(눈)은 똑바로 서 있고 Ting(팅)은 튕겨 나가듯 기운다. 그 사이를 같은 기울기로 비스듬히 잘라 "NUN / Ting"으로 끊어 읽힌다. i의 점 하나만 포인트 색이다.
// 획은 제목의 굵기에 맞춰 직접 그렸다(대문자 높이 100, 소문자 74). 점과 g의 꼬리가 위아래로 같은 만큼 나가서 머리줄에서 가운데에 놓인다.
// 낭독기에는 messages의 common.appName으로 읽힌다. 파비콘(app/icon.svg)은 기운 i 한 글자다.
type Letter = [x: number, d: string]
const N = 'M0 0H30L57 51V0H84V100H54L27 49V100H0Z'
const CUT_N = 'M0 0H30L57 51V0H84L64 100H54L27 49V100H0Z'
const NUN: Letter[] = [
  [0, N],
  [91, 'M0 0H27V66Q27 75 36 75H44Q53 75 53 66V0H80V68Q80 100 48 100H32Q0 100 0 68Z'],
  [178, CUT_N],
]
const TING: Letter[] = [
  [0, 'M0 0H76V25H51.5V100H24.5V25H0Z'],
  [87, 'M0 26H27V100H0Z'],
  [121, 'M0 26H45Q76 26 76 57V100H49V59Q49 50 40 50H36Q27 50 27 59V100H0Z'],
  [204, 'M29 26H76V96Q76 125 47 125H8V103H40Q49 103 49 95V94H29Q0 94 0 65V55Q0 26 29 26ZM36 49Q27 49 27 57V63Q27 71 36 71H49V49Z'],
]

const letters = (list: Letter[]) => list.map(([x, d]) => <path key={x} transform={`translate(${x})`} fillRule="evenodd" d={d} />)

// short: 좁은 화면에서 i 한 글자로 줄인다. 레슨의 머리줄은 폰에서 제목과 진행이 먼저다.
export function Wordmark({ label, short }: { label: string; short?: boolean }) {
  return (
    <>
      <svg data-wordmark role="img" aria-label={label} viewBox="0 -24 553.8 149" className={short ? 'wordmark max-lg:hidden' : 'wordmark'}>
        {letters(NUN)}
        <g transform="matrix(1 0 -0.2 1 279 0)">{letters(TING)}</g>
        <circle className="wordmark-dot" cx="380.3" cy="-4" r="19" />
      </svg>
      {short && (
        <svg role="img" aria-label={label} viewBox="0 -24 45 149" className="wordmark lg:hidden">
          <path d="M14.8 26h27L27 100H0Z" />
          <circle className="wordmark-dot" cx="25.5" cy="-4" r="19" />
        </svg>
      )}
    </>
  )
}
