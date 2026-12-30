// 사이트 이름 "눈팅". 팅의 ㅇ이 눈이고 그 안의 점이 눈동자다. 첫 화면에서는 스크롤하는 동안 눈동자가 글줄을 읽듯이 움직인다 (landing/Gaze.tsx).
// 글자는 Wanted Sans의 굵은 자형에 맞춘 비례로 새로 그렸다. 낭독기와 문서 제목은 messages의 common.appName을 쓴다.
export function Wordmark({ label }: { label: string }) {
  return (
    <svg data-wordmark role="img" aria-label={label} viewBox="40 -850 3345 1870" className="wordmark">
      <path d="M247-815h326v421h977v255H247zM44-12h1688v254h-655v287H749V242H44zM230 404h326v311h1004v257H230z" />
      <path d="M1909-729h904v256h-581v86h524v249h-524v85h725v256H1909zM3047-850h328v1101h-328z" />
      <path fillRule="evenodd" d="M2736 290a655 365 0 1 1 0 730 655 365 0 1 1 0-730zm0 165a470 200 0 1 0 0 400 470 200 0 1 0 0-400z" />
      <circle className="pupil" cx="2736" cy="655" r="152" />
    </svg>
  )
}
