'use client'

import { useRef, type ReactNode } from 'react'

// 코드 열 위의 파일 탭 (DESIGN.md Components 파일 탭). 변경 리뷰(ChangeFiles)와 고칠 수 있는 코드(LiveCode)가 같이 쓴다.
// 탭에서는 ←→로 옮기고 Enter로 연다. 지나가기만 한 파일은 열리지 않는다. 스크롤해도 위에 남는다.
// 좁은 화면에서는 페이지가 스크롤되니 머리줄(52px) 밑에 붙인다. 위 여백 20px은 그 뒤로 들어간다.
export function FileTabs({ id, label, files, open, onOpen, note }: { id: string; label: string; files: string[]; open: string | null; onOpen: (name: string) => void; note: (name: string) => ReactNode }) {
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  return (
    <div role="tablist" aria-label={label} className="sticky -top-5 z-10 -mt-5 max-lg:top-8 flex flex-wrap gap-2 bg-floor px-5 pt-5 pb-2">
      {files.map((f, i) => (
        <button
          key={f}
          ref={(el) => {
            tabs.current[i] = el
          }}
          type="button"
          role="tab"
          id={tabId(id, f)}
          aria-selected={f === open}
          aria-controls={panelId(id, f)}
          tabIndex={f === (open ?? files[0]) ? 0 : -1}
          onClick={() => onOpen(f)}
          onKeyDown={(e) => {
            const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
            if (step === 0) return
            e.preventDefault()
            tabs.current[(i + step + files.length) % files.length]?.focus()
          }}
          className="file-tab"
        >
          <span>{f}</span>
          {note(f)}
        </button>
      ))}
    </div>
  )
}

export const tabId = (id: string, file: string) => `${id}-tab-${file}`
export const panelId = (id: string, file: string) => `${id}-file-${file}`
