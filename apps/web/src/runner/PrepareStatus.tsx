'use client'

import { useTranslations } from 'next-intl'
import { languageName } from '@/languages'
import { kindOfCode } from './errors'
import { useRunner } from './RunnerProvider'

// 실행 환경(컴파일러·표준 라이브러리) 받는 상태. 준비됐거나 시작 전이면 아무것도 그리지 않는다.
export function PrepareStatus() {
  const t = useTranslations('runner')
  const { language, prepareState: s, prepare } = useRunner()
  const name = languageName(language)
  if (s.status === 'loading') {
    const percent = s.totalBytes > 0 ? Math.floor((s.loadedBytes / s.totalBytes) * 100) : 0
    return (
      <p role="status" className="text-[15px] tabular-nums opacity-85">
        {t('preparing', { language: name, percent })}
      </p>
    )
  }
  if (s.status === 'error') {
    return (
      <div role="alert" className="flex items-center gap-3 rounded-[5px] bg-alert-tint px-4 py-2 text-[15px] text-ink">
        <span>{t(`errors.${kindOfCode(s.code)}`, { language: name })}</span>
        <span className="font-mono text-xs text-soft">{s.code}</span>
        <button type="button" onClick={prepare} className="ml-auto rounded border border-current px-2 py-0.5">
          {t('retry')}
        </button>
      </div>
    )
  }
  return null
}
