import type { RunOutcome } from '@prolang/runner'
import { expect, test } from 'vitest'
import { buildContentBundle } from '@/content/build'
import type { Try } from '@/content/schema'
import { triesBeforeText, triesDone } from '@/learn/tries'

const code = 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("hi")\n}\n'
const ok = (stdout: string, exitCode = 0) => ({ kind: 'executed', exec: { exitCode, stdout, stderr: '', truncated: false, timedOut: false, durationMs: 1 } }) as RunOutcome
const broken = { kind: 'compile-error', diagnostics: [], raw: 'x' } as unknown as RunOutcome
const after = (tries: Try[], ...runs: [string, RunOutcome][]) => runs.reduce((n, [content, outcome]) => triesDone(tries, n, code, 'hi\n', { content, outcome }), 0)
const said = code.replace('hi', '안녕')

test('run it, then change the text', () => {
  const tries: Try[] = [{ do: 'run' }, { do: 'text', line: 6 }]
  expect(after(tries, [code, broken])).toBe(0)
  expect(after(tries, [code, ok('hi\n')])).toBe(1)
  expect(after(tries, [code, ok('hi\n')], [code, ok('hi\n')])).toBe(1) // 고치지 않았다
  expect(after(tries, [code, ok('hi\n')], [said + '//', ok('hi\n')])).toBe(1) // 나온 말이 그대로다
  expect(after(tries, [code, ok('hi\n')], [said, broken])).toBe(1)
  expect(after(tries, [code, ok('hi\n')], [said, ok('안녕\n')])).toBe(2)
  expect(after(tries, [said, ok('안녕\n')])).toBe(2) // 처음부터 바꾸고 돌렸다
})

test('break a line and go back', () => {
  const tries: Try[] = [{ do: 'delete', line: 3 }, { do: 'restore' }]
  const gone = code.replace('import "fmt"\n', '')
  expect(after(tries, [code, ok('hi\n')])).toBe(0)
  expect(after(tries, [code.replace('"hi"', 'hi'), broken])).toBe(0) // 다른 곳에서 난 에러
  expect(after(tries, [gone, broken])).toBe(1)
  expect(after(tries, [gone, broken], [gone, broken])).toBe(1)
  expect(after(tries, [gone, broken], [code, ok('hi\n')])).toBe(2)
  // 시킨 글자와 조금 달라도 같은 줄을 바꿔 컴파일되지 않으면 했다고 본다
  expect(after([{ do: 'replace', line: 1, with: 'package hello' }], [code.replace('package main', 'package hey'), broken])).toBe(1)
})

test('the text of a card waits for the error it explains', () => {
  expect(triesBeforeText([{ do: 'run' }, { do: 'text', line: 6 }])).toBe(1)
  expect(triesBeforeText([{ do: 'delete', line: 3 }, { do: 'restore' }])).toBe(1)
  expect(triesBeforeText([{ do: 'run' }, { do: 'replace', line: 7, with: 'x' }])).toBe(2)
})

test('every card with tries says which file line to change', async () => {
  const { problems } = await buildContentBundle('../../content/go', { includeCandidates: true })
  const cards = Object.values(problems).flatMap((p) => (p.type === 'card' && p.card.tries ? [p] : []))
  expect(cards.length).toBeGreaterThan(0)
  for (const p of cards) expect(p.files.example, p.id).toHaveLength(1)
})
