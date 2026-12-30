'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { FileTabs, panelId, tabId } from '@/code/FileTabs'
import type { CodeFileView } from '@/code/highlight'

// 변경 리뷰의 파일 탭 (DESIGN.md Components 변경 리뷰). 처음에는 아무것도 열지 않는다: 볼 파일을 고르는 것이 첫 일이다.
// 코드에서 ←→로 옆 파일에 가는 것은 CodeView의 onSide가 한다.
// 닫힌 파일도 그려 둔 채 숨긴다. 쓰던 지시와 줄 자리가 남는다.
export function ChangeFiles({
  id,
  files,
  open,
  onOpen,
  note,
  empty,
  children,
}: {
  id: string
  files: CodeFileView[]
  open: string | null
  onOpen: (name: string) => void
  note: (name: string) => ReactNode
  empty: string
  children: (file: CodeFileView) => ReactNode
}) {
  const t = useTranslations('review.change')

  const size = ({ change, lines }: CodeFileView) => {
    if (change?.status === 'new') return t('new', { n: lines.length })
    if (change?.status !== 'changed') return t('same')
    return [change.added.length > 0 && `+${change.added.length}`, change.removed.length > 0 && `−${change.removed.length}`].filter(Boolean).join(' ')
  }

  return (
    <>
      <FileTabs
        id={id}
        label={t('files')}
        files={files.map((f) => f.name)}
        open={open}
        onOpen={onOpen}
        note={(name) => {
          const f = files.find((x) => x.name === name)!
          return (
            <>
              <span className={`text-soft ${f.change?.status === 'changed' ? '' : 'font-sans tabular-nums'}`}>{size(f)}</span>
              {note(name)}
            </>
          )
        }}
      />
      {open === null && <p className="px-5 text-[15px] font-semibold">{empty}</p>}
      {files.map((f) => (
        <div key={f.name} role="tabpanel" id={panelId(id, f.name)} aria-labelledby={tabId(id, f.name)} tabIndex={-1} hidden={f.name !== open} className="outline-none">
          {children(f)}
        </div>
      ))}
    </>
  )
}
