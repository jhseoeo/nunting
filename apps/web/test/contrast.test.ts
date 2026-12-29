import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { SYNTAX } from '../src/code/syntax'

const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8')
const color = (name: string) => css.match(new RegExp(`--c-${name}: (#[0-9a-f]{6});`))![1]!

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}

// 코드가 놓이는 바탕: 코드 자리, 내가 고른 줄과 맞힌 줄, 틀린 줄, 가리킨 줄과 정답 줄.
const CODE = ['gi', 'floor', 'seal-tint', 'miss-tint', 'mat-tint']

// 줄 번호와 주석은 회색 글자라서 줄마다 칠한 바탕 위에서도 읽혀야 한다 (WCAG AA 4.5:1).
test.each(CODE)('code is readable on %s', (background) => {
  for (const [name, c] of Object.entries(SYNTAX)) expect(contrast(c, color(background)), name).toBeGreaterThanOrEqual(4.5)
  expect(contrast(color('soft'), color(background)), 'soft').toBeGreaterThanOrEqual(4.5)
})

test.each([
  ['gi', 'mat'], // 파란 매트 위의 흰 글자
  ['on-mat', 'mat'],
  ['mat', 'gi'],
  ['mat', 'floor'],
  ['mat', 'mat-tint'],
  ['seal', 'gi'], // 도장과 맞음
  ['seal', 'seal-tint'],
  ['alert', 'gi'],
  ['alert', 'floor'],
  ['alert', 'alert-tint'],
  ['on-board', 'board'],
  ['on-board', 'board-key'],
  ['board-alert', 'board'],
  ['spark', 'mat'],
])('%s text is readable on %s', (text, background) => {
  expect(contrast(color(text), color(background))).toBeGreaterThanOrEqual(4.5)
})

test('the syntax colors are the ones the styles use', () => {
  expect([color('ink'), color('code-word'), color('code-text'), color('soft')]).toEqual([SYNTAX.ink, SYNTAX.word, SYNTAX.text, SYNTAX.quiet])
})
