import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { FigureView } from '@/content/figure'

// 값이 실제로 어디에 놓이고 무엇이 나오는지 보여 주는 그림. 데이터는 문제의 figure에 있고 여기서는 자리만 계산한다.
// 글자는 모두 고정폭이라 글자 수로 폭을 안다. 움직이지 않는다. 낭독기에는 alt 한 줄로 읽힌다.
const CH = 8.45 // 13px Martian Mono 한 글자
const ROW = 34
const width = (s: string) => [...s].reduce((w, c) => w + (/[ᄀ-힣]/.test(c) ? 12 : CH), 0)
const widest = (...xs: string[]) => Math.max(0, ...xs.map(width))

// read: 읽어서 나온 값이 이미 코드 밑에 매달려 있다(code/Values.tsx). 같은 값을 두 번 보이지 않게 map 안에 무엇이 들었는지만 그린다.
export function Figure({ figure, read = false }: { figure: FigureView; read?: boolean }) {
  return (
    <div translate="no" className="overflow-x-auto">
      {draw(read && figure.kind === 'map' ? { ...figure, heads: [], focus: [], reads: figure.reads.map((r) => ({ ...r, out: [] })) } : figure)}
    </div>
  )
}

function draw(f: FigureView) {
  switch (f.kind) {
    case 'map':
    case 'cases':
      return <MapFigure f={f} />
    case 'slice':
      return <SliceFigure f={f} />
    case 'cut':
      return <CutFigure f={f} />
    case 'vars':
      return <VarsFigure f={f} />
    case 'calls':
      return <CallsFigure f={f} />
    case 'divide':
      return <DivideFigure f={f} />
    case 'io':
      return <IoFigure f={f} />
    case 'loop':
      return <LoopFigure f={f} />
  }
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
function MapFigure({ f }: { f: Extract<FigureView, { kind: 'map' | 'cases' }> }) {
  const t = useTranslations('figure')
  const cases = f.kind === 'cases'
  const rows = cases
    ? f.cases.map((c) => ({ key: f.key, value: c.value, out: c.out, expr: '', label: c.label }))
    : [
        ...f.entries.filter(([k]) => !f.reads.some((r) => r.key === k)).map(([key, value]) => ({ key, value, out: [] as string[], expr: '', label: '' })), // 읽지 않는 칸도 map에 있으니 그린다
        ...f.reads.map((r) => ({ key: r.key, value: f.entries.find(([k]) => k === r.key)?.[1] ?? null, out: r.out, expr: f.heads.length > 0 ? `${f.name}[${r.key}]` : '', label: '' })),
      ]
  const unread = rows.length - (cases ? f.cases.length : f.reads.length) // focus는 읽는 줄만 센다
  const left = cases || f.heads.length === 0 ? 0 : widest(...rows.map((r) => r.expr)) + 34
  const keyW = widest(...rows.map((r) => r.key)) + 22
  const valueW = widest(...rows.map((r) => r.value ?? '')) + 26
  const boxR = left + keyW + valueW
  const colW = f.heads.map((h, i) => widest(h, ...rows.map((r) => r.out[i] ?? '')) + 24)
  const colX = colW.map((_, i) => boxR + 34 + colW.slice(0, i).reduce((a, b) => a + b, 0))
  const top = cases ? 24 : 26
  const inMap = rows.filter((r) => r.value !== null).length
  // 없는 키는 map 상자 아래로 한 칸 떨어뜨린다. cases는 줄마다 상자가 따로라 이름표 몫을 띄운다.
  const y = rows.map((r, i) => (cases ? top + 24 + i * (ROW + 34) : top + i * ROW + (r.value === null ? 10 : 0)))
  const named = !cases && f.heads.length === 0 // 읽는 식이 옆에 없으니 없는 키의 이름을 칸 안에 적는다
  const goneW = named ? Math.max(keyW + valueW, widest(...rows.filter((r) => r.value === null).map((r) => `${r.key} ${t('missing')}`)) + 26) : keyW + valueW
  const w = named ? Math.max(boxR, goneW) + 1 : colX.at(-1)! + colW.at(-1)! + 1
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
            {!cases && missing && <rect x={left + 0.5} y={at + 0.5} width={goneW} height={ROW} rx={4} className="fig-gone" />}
            {!cases && !missing && i > 0 && <line x1={left} y1={at + 0.5} x2={boxR} y2={at + 0.5} className="fig-rule" />}
            {missing ? (
              <text x={left + goneW / 2} y={mid} dy="0.35em" textAnchor="middle" className="fig-note">
                {named && <tspan className="fig-key">{r.key} </tspan>}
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

// slice에서 잘라 내는 그림. 칸 위의 번호가 자르는 자리를 정하고, 식마다 나오는 칸을 그 아래에 한 줄로 채운다.
function CutFigure({ f }: { f: Extract<FigureView, { kind: 'cut' }> }) {
  const left = widest(f.name, ...f.cuts.map((c) => c.expr)) + 20
  const cell = Math.max(44, widest(...f.array) + 22)
  const x = (i: number) => left + i * cell
  const top = 24
  const row = (i: number) => top + ROW + 14 + i * (ROW + 8)
  return (
    <Svg w={x(f.array.length) + 1} h={row(f.cuts.length - 1) + ROW + 2} alt={f.alt}>
      <T x={0} y={top + ROW / 2}>{f.name}</T>
      <rect x={left + 0.5} y={top + 0.5} width={cell * f.array.length} height={ROW} rx={4} className="fig-box" />
      {f.array.map((v, i) => (
        <g key={i}>
          {i > 0 && <line x1={x(i) + 0.5} y1={top} x2={x(i) + 0.5} y2={top + ROW} className="fig-rule" />}
          <T x={x(i) + cell / 2} y={11} at="middle" tone="blue">{i}</T>
          <T x={x(i) + cell / 2} y={top + ROW / 2} at="middle">{v}</T>
        </g>
      ))}
      {f.cuts.map((c, k) => (
        <g key={k}>
          <T x={0} y={row(k) + ROW / 2}>{c.expr}</T>
          <rect x={x(c.from) + 2} y={row(k) + 0.5} width={(c.to - c.from) * cell - 3} height={ROW} rx={4} className="fig-focus" />
          {f.array.slice(c.from, c.to).map((v, i) => (
            <T key={i} x={x(c.from + i) + cell / 2} y={row(k) + ROW / 2} at="middle">{v}</T>
          ))}
        </g>
      ))}
    </Svg>
  )
}

const Note = ({ x, y, at = 'start', children }: { x: number; y: number; at?: 'start' | 'middle' | 'end'; children: ReactNode }) => (
  <text x={x} y={y} dy="0.35em" textAnchor={at} className="fig-note">
    {children}
  </text>
)

// 변수마다 상자 하나. 위가 이름, 상자 안이 값, 아래가 타입이다. 코드에 안 적어서 Go가 채운 칸은 바탕이 파랗다.
function VarsFigure({ f }: { f: Extract<FigureView, { kind: 'vars' }> }) {
  const t = useTranslations('figure')
  const gap = 14
  const cols = f.vars.map((v) => Math.max(68, widest(v.name, v.value, v.type) + 28))
  const left = 40
  const x = cols.map((_, i) => left + cols.slice(0, i).reduce((a, b) => a + b + gap, 0))
  const [name, value, type] = [10, 46, 84]
  const auto = f.vars.some((v) => v.auto)
  return (
    <Svg w={x.at(-1)! + cols.at(-1)! + 1} h={auto ? 124 : 98} alt={f.alt}>
      <Note x={0} y={name}>{t('name')}</Note>
      <Note x={0} y={value}>{t('value')}</Note>
      <Note x={0} y={type}>{t('type')}</Note>
      {f.vars.map((v, i) => {
        const w = cols[i]!
        const mid = x[i]! + w / 2
        return (
          <g key={v.name}>
            <T x={mid} y={name} at="middle">{v.name}</T>
            <rect x={x[i]! + 0.5} y={value - 20.5} width={w} height={41} rx={4} className="fig-box" />
            {v.auto === 'value' && <rect x={x[i]! + 3} y={value - 18} width={w - 5} height={36} rx={3} className="fig-focus" />}
            {v.auto === 'type' && <rect x={mid - width(v.type) / 2 - 8} y={type - 11} width={width(v.type) + 16} height={22} rx={3} className="fig-focus" />}
            <T x={mid} y={value} at="middle">{v.value}</T>
            <T x={mid} y={type} at="middle">{v.type}</T>
          </g>
        )
      })}
      {auto && (
        <>
          <rect x={left} y={108} width={14} height={14} rx={3} className="fig-focus" />
          <Note x={left + 21} y={115}>{t('auto')}</Note>
        </>
      )}
    </Svg>
  )
}

// 함수가 함수를 부르는 그림. 줄 앞의 번호가 도는 순서다. 부르는 줄에서 불린 함수로 갔다가 부른 자리의 다음 줄로 돌아온다.
function CallsFigure({ f }: { f: Extract<FigureView, { kind: 'calls' }> }) {
  const t = useTranslations('figure')
  const line = 24
  const top = 40 // 상자 위에서 첫 줄까지
  const box = (name: string, lines: string[]) => ({ w: widest(`func ${name}()`, ...lines.map((l) => `   ${l}`)) + 24, h: top + (lines.length - 1) * line + 18 })
  const from = box(f.name, f.lines)
  const to = box(f.callee.name, f.callee.lines)
  const toX = from.w + 44
  const callY = top + f.at * line
  const backY = callY + line
  const toY = Math.max(0, callY - top) // 불린 함수의 첫 줄을 부르는 줄과 나란히 둔다
  const step = (i: number) => (i <= f.at ? i + 1 : i + 1 + f.callee.lines.length)
  const lines = (x: number, y: number, ls: string[], n: (i: number) => number) =>
    ls.map((l, i) => (
      <g key={i}>
        <T x={x + 12} y={y + top + i * line} tone="blue">{n(i)}</T>
        <T x={x + 12 + 3 * CH} y={y + top + i * line}>{l}</T>
      </g>
    ))
  const h = Math.max(from.h, toY + to.h, backY + 8)
  return (
    <Svg w={toX + to.w + 1} h={h + 26} alt={f.alt}>
      <Note x={0} y={h + 17}>{t('order')}</Note>
      <rect x={0.5} y={0.5} width={from.w} height={from.h} rx={4} className="fig-box" />
      <T x={12} y={16} tone="dim">{`func ${f.name}()`}</T>
      {lines(0, 0, f.lines, step)}
      <rect x={toX + 0.5} y={toY + 0.5} width={to.w} height={to.h} rx={4} className="fig-box" />
      <T x={toX + 12} y={toY + 16} tone="dim">{`func ${f.callee.name}()`}</T>
      {lines(toX, toY, f.callee.lines, (i) => f.at + 2 + i)}
      <Arrow x1={from.w + 6} x2={toX - 5} y={callY} />
      <g className="fig-line">
        <path d={`M${toX + 20} ${toY + to.h + 1} V${backY} H${from.w + 7}`} />
        <path d={`M${from.w + 11} ${backY - 3.5} L${from.w + 6.5} ${backY} L${from.w + 11} ${backY + 3.5}`} />
      </g>
    </Svg>
  )
}

// 나눗셈마다 한 줄. 결과 상자 안은 남은 값이고, 버린 소수점 아래는 점선 칸에 줄을 그어 둔다.
function DivideFigure({ f }: { f: Extract<FigureView, { kind: 'divide' }> }) {
  const t = useTranslations('figure')
  const typeW = widest(...f.rows.map((r) => r.type)) + 18
  const exprW = widest(...f.rows.map((r) => r.expr))
  const boxX = typeW + exprW + 36
  const keptW = widest(...f.rows.map((r) => r.kept)) + 28
  const dropW = widest(...f.rows.map((r) => r.dropped ?? '')) + 22
  return (
    <Svg w={boxX + keptW + dropW + 40} h={f.rows.length * 46 - 10} alt={f.alt}>
      {f.rows.map((r, i) => {
        const y = i * 46
        const mid = y + 18
        return (
          <g key={i}>
            <T x={0} y={mid} tone="dim">{r.type}</T>
            <T x={typeW} y={mid}>{r.expr}</T>
            <Arrow x1={typeW + exprW + 8} x2={boxX - 5} y={mid} />
            {r.dropped && (
              <>
                <rect x={boxX + keptW + 0.5} y={y + 0.5} width={dropW} height={35} rx={4} className="fig-gone" />
                <text x={boxX + keptW + dropW / 2} y={mid} dy="0.35em" textAnchor="middle" className="fig-old">
                  {r.dropped}
                </text>
                <Note x={boxX + keptW + dropW + 9} y={mid}>{t('dropped')}</Note>
              </>
            )}
            <rect x={boxX + 0.5} y={y + 0.5} width={keptW} height={35} rx={4} className="fig-box" />
            <T x={boxX + keptW / 2} y={mid} at="middle">{r.kept}</T>
          </g>
        )
      })}
    </Svg>
  )
}

// 함수를 한 번 호출한 그림. 왼쪽에서 넣은 값이 그 자리의 매개변수로 들어가고, 돌려준 값이 오른쪽으로 나온다.
function IoFigure({ f }: { f: Extract<FigureView, { kind: 'io' }> }) {
  const top = 26
  const rows = Math.max(f.ins.length, f.outs.length)
  const h = rows * ROW
  const inW = widest(...f.ins.map((v) => v.value))
  const boxX = inW + 38
  const boxW = Math.max(widest(f.name) + 32, widest(...f.ins.map((v) => v.name)) + 52)
  const outX = boxX + boxW + 38
  const outW = widest(...f.outs) + 20
  const at = (i: number, n: number) => top + ((i + 0.5) * h) / n // 개수가 달라도 상자 높이에 고르게 놓는다
  return (
    <Svg w={outX + outW + 1} h={top + h + 2} alt={f.alt}>
      <T x={boxX + 1} y={12}>{f.name}</T>
      <rect x={boxX + 0.5} y={top + 0.5} width={boxW} height={h} rx={4} className="fig-box" />
      {f.ins.map((v, i) => (
        <g key={v.name}>
          <T x={inW} y={at(i, f.ins.length)} at="end">{v.value}</T>
          <Arrow x1={inW + 7} x2={boxX - 3} y={at(i, f.ins.length)} />
          <T x={boxX + 12} y={at(i, f.ins.length)} tone="dim">{v.name}</T>
        </g>
      ))}
      {f.outs.map((v, i) => (
        <g key={i}>
          <Arrow x1={boxX + boxW + 7} x2={outX - 4} y={at(i, f.outs.length)} />
          <rect x={outX} y={at(i, f.outs.length) - 12} width={outW} height={24} rx={3} className="fig-focus" />
          <T x={outX + outW / 2} y={at(i, f.outs.length)} at="middle">{v}</T>
        </g>
      ))}
    </Svg>
  )
}

// 반복마다 한 줄. 왼쪽 번호가 몇 번째 반복인지이고, 끝 줄(stop)은 조건이 안 맞아서 중괄호 안으로 안 들어간 때다.
function LoopFigure({ f }: { f: Extract<FigureView, { kind: 'loop' }> }) {
  const t = useTranslations('figure')
  const top = 26
  const left = 30
  const colW = f.heads.map((head, i) => widest(head, ...f.rows.map((r) => r[i]!), f.stop?.[i] ?? '') + 28)
  const colX = colW.map((_, i) => left + colW.slice(0, i).reduce((a, b) => a + b, 0))
  const right = colX.at(-1)! + colW.at(-1)!
  const cells = (r: string[], y: number) => r.map((v, i) => <T key={i} x={colX[i]! + colW[i]! / 2} y={y} at="middle">{v}</T>)
  const end = top + f.rows.length * ROW
  return (
    <Svg w={right + 1} h={end + (f.stop ? ROW + 12 : 2)} alt={f.alt}>
      {f.heads.map((head, i) => (
        <T key={i} x={colX[i]! + colW[i]! / 2} y={12} at="middle" tone="dim">{head}</T>
      ))}
      <rect x={left + 0.5} y={top + 0.5} width={right - left - 1} height={f.rows.length * ROW} rx={4} className="fig-box" />
      {f.rows.map((r, i) => (
        <g key={i}>
          {i > 0 && <line x1={left} y1={top + i * ROW + 0.5} x2={right} y2={top + i * ROW + 0.5} className="fig-rule" />}
          <T x={left - 16} y={top + (i + 0.5) * ROW} at="middle" tone="blue">{i + 1}</T>
          {cells(r, top + (i + 0.5) * ROW)}
        </g>
      ))}
      {f.stop && (
        <>
          <rect x={left + 0.5} y={end + 8.5} width={right - left - 1} height={ROW} rx={4} className="fig-gone" />
          <Note x={left - 16} y={end + 8 + ROW / 2} at="middle">{t('stop')}</Note>
          {cells(f.stop, end + 8 + ROW / 2)}
        </>
      )}
    </Svg>
  )
}
