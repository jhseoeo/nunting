import { expect, test } from 'vitest'
import { buildContentBundle } from '@/content/build'
import { lineRange } from '@/learn/lines'

const content = await buildContentBundle('../../content/go', { includeCandidates: true })
const steps = Object.values(content.problems).flatMap((p) =>
  p.type === 'card'
    ? [{ id: p.id, code: p.files.example![0]!.content, texts: [p.card.intro?.ko ?? '', p.prompt.ko], figure: p.figure, out: p.card.expectedOutput.trimEnd() }]
    : p.type === 'quiz'
      ? [{ id: p.id, code: p.files.code![0]!.content, texts: [p.prompt.ko, p.quiz.explanation.ko], figure: p.figure, out: 'does' in p.quiz ? p.quiz.expectedOutput.trimEnd() : p.quiz.choices[p.quiz.answer]! }]
      : [],
)

test('a line the text points at is in the code, has something on it, and is the number it says', () => {
  let seen = 0
  for (const { id, code, texts } of steps) {
    const lines = code.split('\n')
    for (const [, label, href] of texts.join('\n').matchAll(/\[([^\]]+)\]\((#[^)]*)\)/g)) {
      const [from, to] = lineRange(href) ?? [0, 0]
      expect(label, id).toBe(from === to ? `${from}번 줄` : `${from}~${to}번 줄`)
      for (const n of [from, to]) expect(lines[n - 1]?.trim(), `${id} ${label}`).toBeTruthy()
      seen++
    }
  }
  expect(seen).toBeGreaterThan(3) // 꼭 찾아봐야 하는 줄만 가리킨다
})

test('links to other places are not lines', () => {
  expect([lineRange('#L6'), lineRange('#L6-L9'), lineRange('#top'), lineRange('https://go.dev/#L6'), lineRange(undefined)]).toEqual([[6, 6], [6, 9], null, null, null])
})

// 그림의 값은 검증기가 보지 않는다. 답(검증기가 실행 결과와 맞춘 것)과 같은지 여기서 본다.
test('figures of calls, loops, divisions and variables show what the program does', () => {
  const kinds = new Set<string>()
  for (const { id, code, figure: f, out } of steps) {
    if (f?.kind === 'calls') {
      expect(f.lines[f.at], id).toBe(`${f.callee.name}()`)
      const ran = [...f.lines.slice(0, f.at), ...f.callee.lines, ...f.lines.slice(f.at + 1)]
      expect(ran.map((l) => /^fmt\.Println\("(.*)"\)$/.exec(l)?.[1]).join('\n'), id).toBe(out)
    }
    else if (f?.kind === 'divide') expect(f.rows.map((r) => r.kept).join('\n'), id).toBe(out)
    else if (f?.kind === 'vars') for (const v of f.vars) expect(v.auto === 'type' ? code.includes(`${v.name} := ${v.value}`) : code.includes(`var ${v.name} ${v.type}${v.auto === 'value' ? '\n' : ` = ${v.value}`}`), `${id} ${v.name}`).toBe(true)
    else if (f?.kind === 'io') {
      const [, receiver, params] = new RegExp(`func (?:\\(([^)]*)\\) )?${f.name}\\(([^)]*)\\)`).exec(code) ?? [] // 메서드면 receiver도 받는 값이다
      expect([receiver, ...(params?.split(', ') ?? [])].filter(Boolean).map((p) => p!.split(' ')[0]), id).toEqual(f.ins.map((v) => v.name))
      if (f.outs.length > 1) expect(code, id).toMatch(new RegExp(`func ${f.name}\\([^)]*\\) \\((\\w+, ){${f.outs.length - 1}}\\w+\\)`))
    }
    else if (f?.kind === 'cut') {
      const values = new RegExp(`\\b${f.name} := \\[\\]\\w+\\{([^}]*)\\}`).exec(code)![1]!.replaceAll('"', '').split(', ')
      expect(f.array, id).toEqual(values)
      const shown = f.cuts.map((c) => (c.expr.includes(':') ? `[${f.array.slice(c.from, c.to).join(' ')}]` : f.array.slice(c.from, c.to).join(' ')))
      expect(shown.join('\n'), id).toBe(out)
      for (const c of f.cuts) expect(code, `${id} ${c.expr}`).toContain(c.expr)
    }
    else if (f?.kind === 'loop') for (const head of f.heads) expect(code, `${id} ${head}`).toContain(head)
    else continue
    kinds.add(f.kind)
  }
  expect([...kinds].sort()).toEqual(['calls', 'cut', 'divide', 'io', 'loop', 'vars'])
})
