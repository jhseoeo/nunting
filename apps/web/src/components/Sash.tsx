// 첫 화면을 가로지르는 띠와 매듭. 한쪽 끝에는 이름 자수가, 다른 끝에는 진행을 세는 테이프가 있다. 장식이라 낭독기에는 읽히지 않는다.
export function Sash({ label }: { label: string }) {
  const edge = 'var(--c-mat-deep)'
  return (
    <svg aria-hidden viewBox="0 0 1280 440" preserveAspectRatio="xMaxYMin slice" className="absolute inset-0 h-[260px] w-full overflow-visible lg:h-full">
      <defs>
        <pattern id="stitch" width="12" height="13" patternUnits="userSpaceOnUse">
          <path d="M0 12.5h12" stroke="#cfd6e1" strokeWidth="1.4" />
        </pattern>
      </defs>
      <g className="max-lg:hidden">
        <g transform="translate(905 96) rotate(13)">
          <path d="M0-20h92v324H0z" fill="#fff" />
          <path d="M0-20h92v324H0z" fill="url(#stitch)" />
          <path d="M0 190h92v114H0z" fill="var(--c-ink)" />
          <path d="M0 210h92v16H0zM0 242h92v16H0z" fill="#fff" />
        </g>
        <g transform="translate(1010 84) rotate(-15)">
          <path d="M0-10h92v330H0z" fill="#fff" />
          <path d="M0-10h92v330H0z" fill="url(#stitch)" />
          <text transform="translate(33 86) rotate(90)" fontWeight="900" fontSize="40" letterSpacing="-1" fill="var(--c-ink)" style={{ fontFamily: 'var(--font-sans)' }}>
            {label}
          </text>
        </g>
      </g>
      <path d="M-800 22h2100v92H-800z" fill="#fff" />
      <path d="M-800 22h2100v92H-800z" fill="url(#stitch)" />
      <path d="M-800 114h1700M1080 114h220" stroke={edge} strokeWidth="7" />
      <g strokeLinejoin="round" stroke={edge} strokeWidth="7" fill="#fff">
        <path d="M936 0 1040-8 1080 138 970 150Z" />
        <path d="M949 1 983 147M962-1 996 146M975-2 1009 144M988-3 1022 143M1001-4 1035 142M1014-5 1048 141M1027-6 1061 139" stroke="#cfd6e1" strokeWidth="1.6" />
        <path d="M886 128 936 76 966 148 912 170Z" />
      </g>
    </svg>
  )
}
