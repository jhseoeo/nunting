import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { FigureView } from '@/content/figure'

// 값이 실제로 어디에 놓이고 무엇이 나오는지 보여 주는 그림. 데이터는 문제의 figure에 있고 여기서는 자리만 계산한다.
// 글자는 모두 고정폭이라 글자 수로 폭을 안다. 움직이지 않는다. 낭독기에는 alt 한 줄로 읽힌다.
const CH = 7.8 // 13px IBM Plex Mono 한 글자
const ROW = 34
const width = (s: string) => [...s].reduce((w, c) => w + (/[ᄀ-힣]/.test(c) ? 12 : CH), 0)
const widest = (...xs: string[]) => Math.max(0, ...xs.map(width))

export function Figure({ figure }: { figure: FigureView }) {
  return <div translate="no">{figure.kind === 'slice' ? <SliceFigure f={figure} /> : <MapFigure f={figure} />}</div>
}

function Svg({ w, h, alt, children }: { w: number; h: number; alt: string; children: ReactNode }) {
  return (
    <svg data-figure role="img" aria-label={alt} viewBox={`0 0 ${Math.ceil(w)} ${Math.ceil(h)}`} width={Math.ceil(w)} className="figure h-auto max-w-full">
      {children}
    </svg>
  )
}

const T = ({ x, y, at = 'start', tone, children }: { x: number; y: number; at?: 'start' | 'middle' | 'end'; tone?: 'dim' | 'blue'; children: ReactNode }) => (
  <text x={x} y={y} dy="0.35em" textAnchor={at} className={tone === 'dim' ? 'fig-dim' : tone === 'blue' ? 'fig-blue' : undefined}>
    {children}
  </text>
)

function Arrow({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return (
    <g className="fig-line">
      <line x1={x1} y1={y} x2={x2 - 1} y2={y} />
      <path d={`M${x2 - 5} ${y - 3.5} L${x2 - 0.5} ${y} L${x2 - 5} ${y + 3.5}`} />
    </g>
  )
}

// map에서 키를 찾는 그림. 줄마다 왼쪽은 읽는 식, 가운데는 map의 그 칸, 오른쪽은 나온 값이다. 없는 키는 map 밖의 점선 칸이다.
// cases: 같은 식을 서로 다른 map에서 읽는다(map마다 상자 하나와 그 위에 누구의 것인지).
function MapFigure({ f }: { f: Exclude<FigureView, { kind: 'slice' }> }) {
  const t = useTranslations('figure')
  const cases = f.kind === 'cases'
  const rows = cases
    ? f.cases.map((c) => ({ key: f.key, value: c.value, out: c.out, expr: '', label: c.label }))
    : [
        ...f.entries.filter(([k]) => !f.reads.some((r) => r.key === k)).map(([key, value]) => ({ key, value, out: [] as string[], expr: '', label: '' })), // 읽지 않는 칸도 map에 있으니 그린다
        ...f.reads.map((r) => ({ key: r.key, value: f.entries.find(([k]) => k === r.key)?.[1] ?? null, out: r.out, expr: `${f.name}[${r.key}]`, label: '' })),
      ]
  const unread = rows.length - (cases ? f.cases.length : f.reads.length) // focus는 읽는 줄만 센다
  const left = cases ? 0 : widest(...rows.map((r) => r.expr)) + 34
  const keyW = widest(...rows.map((r) => r.key)) + 22
  const valueW = widest(...rows.map((r) => r.value ?? '')) + 26
  const boxR = left + keyW + valueW
  const colW = f.heads.map((h, i) => widest(h, ...rows.map((r) => r.out[i] ?? '')) + 24)
  const colX = colW.map((_, i) => boxR + 34 + colW.slice(0, i).reduce((a, b) => a + b, 0))
  const top = cases ? 24 : 26
  const inMap = rows.filter((r) => r.value !== null).length
  // 없는 키는 map 상자 아래로 한 칸 떨어뜨린다. cases는 줄마다 상자가 따로라 이름표 몫을 띄운다.
  const y = rows.map((r, i) => (cases ? top + 24 + i * (ROW + 34) : top + i * ROW + (r.value === null ? 10 : 0)))
  const w = colX.at(-1)! + colW.at(-1)! + 1
  const h = y.at(-1)! + ROW + 2
  return (
    <Svg w={w} h={h} alt={f.alt}>
      {f.focus.map(({ rows: rs, cols }, i) => {
        const a = Math.min(...rs) + unread
        const b = Math.max(...rs) + unread
        const last = cols.at(-1)!
        return <rect key={i} x={colX[cols[0]!]! + 1} y={y[a]! + 3} width={colX[last]! + colW[last]! - colX[cols[0]!]! - 2} height={y[b]! - y[a]! + ROW - 6} rx={4} className="fig-focus" />
      })}
      {!cases && <T x={left + 1} y={12}>{f.name}</T>}
      {f.heads.map((head, i) => (
        <T key={i} x={colX[i]! + colW[i]! / 2} y={12} at="middle" tone="dim">
          {head}
        </T>
      ))}
      {!cases && inMap > 0 && <rect x={left + 0.5} y={top + 0.5} width={keyW + valueW} height={inMap * ROW} rx={4} className="fig-box" />}
      {rows.map((r, i) => {
        const at = y[i]!
        const mid = at + ROW / 2
        const missing = r.value === null
        return (
          <g key={i}>
            {cases && (
              <text x={1} y={at - 11} dy="0.35em">
                {f.name}
                <tspan dx={8} className="fig-note">
                  {r.label}
                </tspan>
              </text>
            )}
            {r.expr && (
              <>
                <T x={0} y={mid}>{r.expr}</T>
                <Arrow x1={left - 27} x2={left - 4} y={mid} />
              </>
            )}
            {cases && <rect x={0.5} y={at + 0.5} width={keyW + valueW} height={ROW} rx={4} className={missing ? 'fig-box fig-empty' : 'fig-box'} />}
            {!cases && missing && <rect x={left + 0.5} y={at + 0.5} width={keyW + valueW} height={ROW} rx={4} className="fig-gone" />}
            {!cases && !missing && i > 0 && <line x1={left} y1={at + 0.5} x2={boxR} y2={at + 0.5} className="fig-rule" />}
            {missing ? (
              <text x={left + (keyW + valueW) / 2} y={mid} dy="0.35em" textAnchor="middle" className="fig-note">
                {t('missing')}
              </text>
            ) : (
              <>
                <line x1={left + keyW + 0.5} y1={at} x2={left + keyW + 0.5} y2={at + ROW} className="fig-rule" />
                <T x={left + 11} y={mid}>{r.key}</T>
                <T x={left + keyW + valueW / 2} y={mid} at="middle">
                  {r.value}
                </T>
              </>
            )}
            {r.out.length > 0 && <Arrow x1={boxR + 7} x2={boxR + 30} y={mid} />}
            {r.out.map((o, k) => (
              <T key={k} x={colX[k]! + colW[k]! / 2} y={mid} at="middle">
                {o}
              </T>
            ))}
          </g>
        )
      })}
    </Svg>
  )
}

// 배열 하나를 여러 slice가 같이 보는 그림. 위와 아래의 괄호가 slice마다 보는 칸이고, 쓴 칸에는 옛 값과 새 값을 둘 다 적는다.
function SliceFigure({ f }: { f: Extract<FigureView, { kind: 'slice' }> }) {
  const cell = 64
  const top = 58
  const x = (i: number) => 1 + i * cell
  const w = x(f.array.length) + 1
  const bottom = top + 44
  const { write } = f
  const cx = x(write.at) + cell / 2
  const [up, down] = f.views
  const bracket = (v: { from: number; to: number }, y: number, tip: number) => <path d={`M${x(v.from) + 4} ${tip} V${y} H${x(v.to) - 4} V${tip}`} className="fig-line" />
  return (
    <Svg w={w} h={bottom + 58} alt={f.alt}>
      <rect x={x(write.at)} y={top} width={cell} height={44} className="fig-focus" />
      <rect x={1} y={top} width={cell * f.array.length} height={44} rx={4} className="fig-box fig-clear" />
      {f.array.map((v, i) => (
        <g key={i}>
          {i > 0 && <line x1={x(i)} y1={top} x2={x(i)} y2={bottom} className="fig-rule" />}
          {i === write.at ? (
            <>
              <text x={cx - 6} y={top + 22} dy="0.35em" textAnchor="end" className="fig-old">
                {v}
              </text>
              <T x={cx + 2} y={top + 22}>{write.value}</T>
            </>
          ) : (
            <T x={x(i) + cell / 2} y={top + 22} at="middle">
              {v}
            </T>
          )}
        </g>
      ))}
      <T x={x(up.from) + 4} y={10}>{up.name}</T>
      {bracket(up, 24, 32)}
      <T x={cx} y={43} at="middle" tone="blue">
        {`${up.name}[${write.at - up.from}]`}
      </T>
      <T x={cx} y={bottom + 15} at="middle" tone="blue">
        {`${down.name}[${write.at - down.from}]`}
      </T>
      {bracket(down, bottom + 34, bottom + 26)}
      <T x={x(down.from) + 4} y={bottom + 48}>{down.name}</T>
    </Svg>
  )
}
