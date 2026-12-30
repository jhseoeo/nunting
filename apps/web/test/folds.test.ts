// 접는 질문과 테스트가 든 코드: 콘텐츠에서 화면 데이터까지. 답을 말하는 질문은 답을 열기 전에 화면으로 가지 않는다.
import { fileURLToPath } from 'node:url'
import { reportOf } from '@prolang/runner'
import { beforeAll, expect, test } from 'vitest'
import { isTestFile } from '../src/code/testFile'
import { buildContentBundle, type ContentBundle } from '../src/content/build'
import { toProblemView } from '../src/content/views'
import { cleanNotes, findReview, reviewKey } from '../src/review/grade'

let content: ContentBundle
beforeAll(async () => {
  content = await buildContentBundle(fileURLToPath(new URL('./fixtures/content/go', import.meta.url)), { includeCandidates: true })
})

test('a card carries its folded questions and its own question', async () => {
  const view = await toProblemView(content.problems['card.tests.001']!, 'ko')
  expect(view.folds?.map((f) => [f.ask, f.after])).toEqual([
    ['테스트는 왜 필요한가요?', undefined],
    ['30은 왜 안 넣었나요?', true],
  ])
  expect(view).toMatchObject({ type: 'card', predict: { does: true, question: '이 테스트는 `Fee`에 무엇을 넣나요?', choices: ['30', '40', '0'], answer: 1 } })
})

test('the folded questions of an answer key stay on the server until the answer opens', async () => {
  const problem = findReview(content, 'review.tests.001')
  const view = await toProblemView(problem, 'ko')
  expect(JSON.stringify(view)).not.toContain('테스트가 통과했는데')
  expect(reviewKey(content, problem, 'ko')[0]!.folds).toEqual([{ ask: '테스트가 통과했는데 왜 틀렸나요?', answer: '테스트가 틀린 값을 기다려서 통과했어요.' }])
  expect(cleanNotes(problem, 'ko')).toBeUndefined()
})

test('a review whose code brings its own test has no separate visible tests', async () => {
  const view = await toProblemView(content.problems['review.tests.001']!, 'ko')
  if (view.type !== 'review') throw new Error(view.type)
  expect(view.files.map((f) => f.name)).toEqual(['fee.go', 'fee_test.go'])
  expect(view.tests).toEqual([])
})

test.each([
  ['fee_test.go', true],
  ['main.test.ts', true],
  ['test_main.py', true],
  ['main.go', false],
  ['latest.py', false],
  ['test_main.go', false],
  ['contest.ts', false],
])('%s is a test file: %s', (name, is) => expect(isTestFile(name)).toBe(is))

const exec = { exitCode: 1, stdout: '', stderr: '', truncated: false, timedOut: false, durationMs: 1 }
test('the report is what the tool printed, or one line for each test', () => {
  const tests = [
    { name: 'a', passed: true, output: 'not shown' },
    { name: 'b', passed: false, output: 'expected 5 to be 0\n  at main.test.ts:9\n' },
    { name: 'c', passed: false, skipped: true, output: '' },
  ]
  expect(reportOf({ kind: 'tested', exec, tests, allPassed: false })).toBe('PASS a\nFAIL b\n    expected 5 to be 0\n      at main.test.ts:9\nSKIP c\n')
  expect(reportOf({ kind: 'tested', exec, tests, allPassed: false, report: '--- FAIL: b\n' })).toBe('--- FAIL: b\n')
})
