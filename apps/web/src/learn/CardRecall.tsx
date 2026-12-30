'use client'

import { useTranslations } from 'next-intl'
import { Markdown } from '@/markdown/Markdown'
import { CardExample } from './CardExample'
import { Folds } from './Folds'
import { PointLines } from './lines'
import type { LessonCard } from './lessonCard'

// 틀린 문제의 답이 열린 뒤, 놓친 밑구조의 설명 카드를 그 자리에서 펼친다. 처음에는 접혀 있다.
// 화면만 바뀐다. 레슨으로 가지 않고 진도, 도감, 복습 날짜에도 남기지 않는다.
export function CardRecall({ cards }: { cards: LessonCard[] }) {
  const t = useTranslations('card')
  if (cards.length === 0) return null
  return (
    // 카드의 줄 링크는 이 아래 예제의 줄이다. 왼쪽에 있는 문제 코드의 줄을 밝히지 않게 끊는다
    <PointLines value={null}>
      <div className="space-y-4">
        {cards.map((c) => (
          <details key={c.id} data-card-recall={c.id} className="border-t-2 border-ink pt-4">
            <summary className="w-fit cursor-pointer font-bold">{t('recall', { title: c.title })}</summary>
            <div className="space-y-4 pt-4">
              {/* 레슨에서는 코드 옆에 글이 있다. 여기는 한 열이라 글을 먼저 둔다. 코드가 먼저면 글이 화면 밖에서 시작한다 */}
              {/* 글에 나오는 줄 번호를 왼쪽에 있는 문제 코드의 번호로 읽지 않게 한다 */}
              <p className="text-[15px] text-soft">{t('recallLines')}</p>
              {c.pages.map((v) => (
                <div key={v.id} className="space-y-4">
                  {v.intro && <Markdown source={v.intro} />}
                  <Markdown source={v.prompt} />
                  <Folds folds={v.folds} />
                  <Folds folds={v.folds} after />
                  <div className="space-y-4 bg-floor py-4">
                    <CardExample view={v} />
                  </div>
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </PointLines>
  )
}
