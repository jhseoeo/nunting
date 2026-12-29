import { useTranslations } from 'next-intl'
import { CodeView } from '@/code/CodeView'
import type { ProblemView } from '@/content/views'

// 설명 카드의 코드와 실행 결과. 레슨의 카드 단계와, 틀린 뒤 다시 펼친 카드가 같이 쓴다.
export function CardExample({ view }: { view: Extract<ProblemView, { type: 'card' }> }) {
  return (
    <>
      {view.example.map((f) => (
        <CodeView key={f.name} file={f} />
      ))}
      <Output text={view.expectedOutput} />
    </>
  )
}

// 실행 결과는 코드 바로 밑의 전광판이다
export function Output({ text }: { text: string }) {
  const t = useTranslations('card')
  return (
    <figure className="mx-4 overflow-hidden rounded-[6px] bg-board text-white lg:mx-5">
      <figcaption className="px-5 pt-3 text-[15px] text-on-board">{t('output')}</figcaption>
      <pre data-testid="expected-output" translate="no" className="max-h-80 overflow-auto whitespace-pre px-5 pt-1 pb-4 font-mono text-[15px] leading-[1.7] font-medium">
        {text}
      </pre>
    </figure>
  )
}
