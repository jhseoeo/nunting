import { expect, test } from 'vitest'
import ko from '../messages/ko.json'
import { buildContentBundle } from '../src/content/build.ts'
import { outline } from '../src/content/outline.ts'
import { isOpen, PATH } from '../src/components/landing/path.ts'

// 첫 화면의 레슨 열 개는 실제 순서의 첫 단계와 같아야 한다. 준비 중인 레슨은 이름으로 맞춰 본다.
test('the landing lists the same lessons as the first Go stage', async () => {
  const { curriculum } = await buildContentBundle('../../content/go', { includeCandidates: true })
  const names = ko.picker.path.lessons
  expect(PATH.map((p) => ('round' in p ? p.round : names[p.key].name))).toEqual(
    outline(curriculum)[0]!.lessons.map((l) => ('soon' in l ? l.soon.ko : l.round.id)),
  )
})

test('a lesson is open only when its round is in the bundle', () => {
  expect(PATH.filter((p) => isOpen(p, ['hello-world', 'if-for', 'defer'])).map((p) => p.key)).toEqual(['hello', 'flow'])
})
