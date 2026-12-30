'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { HighlightedLine } from '@/code/highlight'
import { OUTPUT, SPOTS, TICKS } from './readTrace'
import { Tokens } from './Tokens'

const CHOICES = ['sum', 'average', 'max'] as const
const LAST = TICKS.length - 1
const clamp = (n: number, max: number) => Math.min(max, Math.max(0, Math.floor(n)))

// 스크롤한 만큼 코드가 나오고 실행된다. 스크롤을 붙잡지 않고 자리만 읽으므로 빨리 내려가면 바로 끝난 모습이고, 올라가면 되감긴다.
// 서버가 그린 모습은 다 실행한 모습이다. 움직임을 끈 사람에게는 그대로 둔다.
export function ReadDemo({ lines }: { lines: HighlightedLine[] }) {
  const t = useTranslations('picker.read')
  const code = useRef<HTMLDivElement>(null)
  const run = useRef<HTMLDivElement>(null)
  const [live, setLive] = useState(false)
  const [shown, setShown] = useState(lines.length)
  const [tick, setTick] = useState(LAST)
  const [picked, setPicked] = useState<(typeof CHOICES)[number] | null>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let most = 0 // 한 번 나온 줄은 다시 숨기지 않는다
    const read = () => {
      frame = 0
      const vh = window.innerHeight
      most = Math.max(most, clamp(((vh * 0.92 - code.current!.getBoundingClientRect().top) / (vh * 0.42)) * lines.length, lines.length))
      setShown(most)
      const r = run.current!.getBoundingClientRect()
      setTick(clamp(((vh * 0.6 - r.top) / (r.height - vh * 0.45)) * TICKS.length, LAST))
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(read)
    }
    setLive(true)
    read()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [lines.length])

  const now = TICKS[tick]!
  const said = now.output ? t('end', { value: OUTPUT }) : now.turn > 0 ? t('turn', { n: now.turn }) : now.at > 2 ? t('start') : '\u00a0'
  // 값이 붙은 줄의 수만큼 아래 줄이 내려간다. 자리는 처음부터 잡아 두어 다른 글을 밀지 않는다.
  const gapsAbove = (line: number) => SPOTS.filter((s, i) => s.line < line && now.values[i] !== null).length
  const nudge = (line: number) => ({ '--line': line - 1, '--gaps': gapsAbove(line) }) as CSSProperties
  const cell = (line: number, name: string) => {
    const text = lines[line - 1]!.tokens.map((x) => x.content).join('')
    const at = text.indexOf(name)
    const tabs = text.slice(0, at).split('\t').length - 1
    return { '--tabs': tabs, '--col': at - tabs, '--len': name.length } as CSSProperties
  }

  return (
    <section data-read data-live={live || undefined} className="read">
      <div className="read-look">
        <h2 className="land-title">{t('lookTitle')}</h2>
        <p className="land-text">
          <span className="scroll-only">{t('lookScroll')} </span>
          {t('lookText')}
        </p>
      </div>
      <div className="read-play">
        <div className="read-stage">
          <figure aria-label={t('codeLabel')} translate="no" className="read-code">
            <div ref={code} className="read-lines">
              <span aria-hidden data-on={(live && now.at > 0) || undefined} className="read-now" style={nudge(now.at || 1)} />
              {lines.map((l, i) => (
                <div key={i} data-read-line={i + 1} data-out={i >= shown || undefined} className="read-line" data-at={(live && now.at === i + 1) || undefined} style={nudge(i + 1)}>
                  <span aria-hidden className="read-no">
                    <span>{i + 1}</span>
                  </span>
                  <code>
                    <Tokens line={l} />
                  </code>
                  {SPOTS.map((s, j) =>
                    s.line === i + 1 && now.values[j] !== null ? (
                      <span key={j} aria-hidden data-read-value={s.name} className="read-value" style={cell(s.line, s.name)}>
                        <b key={now.values[j]}>{now.values[j]}</b>
                      </span>
                    ) : null,
                  )}
                </div>
              ))}
            </div>
            <div data-out={!now.output || undefined} className="read-output">
              <span className="font-sans">{t('output')}</span>
              <b>{OUTPUT}</b>
            </div>
          </figure>
        </div>
        <div ref={run} className="read-run">
          <div className="read-pin">
            <h2 className="land-title">{t('runTitle')}</h2>
            <p className="land-text">{t('runText')}</p>
            <p aria-hidden className="read-turn">
              <span key={said}>{said}</span>
            </p>
          </div>
        </div>
      </div>
      <Ask picked={picked} onPick={setPicked} />
    </section>
  )
}

function Ask({ picked, onPick }: { picked: (typeof CHOICES)[number] | null; onPick: (c: (typeof CHOICES)[number]) => void }) {
  const t = useTranslations('picker.read')
  return (
    <div className="read-ask">
      <h2 className="land-title">{t('askTitle')}</h2>
      <div className="picks">
        {CHOICES.map((c) => (
          <button key={c} type="button" aria-pressed={picked === c} data-right={(picked === c && c === 'average') || undefined} onClick={() => onPick(c)} className="pick">
            {t(`choices.${c}`)}
          </button>
        ))}
      </div>
      <p role="status" className="read-reply">
        {picked && <span key={picked}>{t(`replies.${picked}`)}</span>}
      </p>
    </div>
  )
}
