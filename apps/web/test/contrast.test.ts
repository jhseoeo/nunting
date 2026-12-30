import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { SYNTAX } from '../src/code/syntax'

const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8')
// 토큰 하나의 색. 포인트 색에서 섞어 만든 토큰(color-mix)은 같은 방식으로 셈한다.
const color = (name: string): string => {
  const value = css.match(new RegExp(`--c-${name}: ([^;]+);`))![1]!
  const mix = /^color-mix\(in srgb, var\(--c-([a-z-]+)\) (\d+)%, var\(--c-([a-z-]+)\)\)$/.exec(value)
  if (!mix) return value
  const [a, b] = [color(mix[1]!), color(mix[3]!)]
  const part = Number(mix[2]) / 100
  return `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * part + parseInt(b.slice(i, i + 2), 16) * (1 - part)).toString(16).padStart(2, '0')).join('')}`
}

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

// 코드가 놓이는 바탕: 첫 화면, 코드 자리, 틀린 줄, 가리킨 줄과 내가 고른 줄, 맞힌 줄과 정답 줄, 첫 화면의 지금 실행하는 줄.
const CODE = ['gi', 'floor', 'miss-tint', 'point', 'ok-tint', 'mat']

// 줄 번호와 주석은 회색 글자라서 줄마다 칠한 바탕 위에서도 읽혀야 한다 (WCAG AA 4.5:1).
test.each(CODE)('code is readable on %s', (background) => {
  for (const [name, c] of Object.entries(SYNTAX)) expect(contrast(c, color(background)), name).toBeGreaterThanOrEqual(4.5)
  expect(contrast(color('soft'), color(background)), 'soft').toBeGreaterThanOrEqual(4.5)
})

test.each([
  ['gi', 'accent'], // 주 버튼과 지금 줄 번호의 검은 글자
  ['gi', 'ink'], // 값 표시
  ['accent', 'gi'],
  ['accent', 'floor'],
  ['accent', 'mat'],
  ['ink', 'key'], // 보기
  ['soft', 'mat'],
  ['soft', 'key'],
  ['ok', 'gi'],
  ['ok', 'floor'],
  ['ok', 'mat'],
  ['ok', 'ok-tint'],
  ['ink', 'ok-tint'],
  ['alert', 'gi'],
  ['alert', 'mat'],
  ['alert', 'alert-tint'],
])('%s text is readable on %s', (text, background) => {
  expect(contrast(color(text), color(background))).toBeGreaterThanOrEqual(4.5)
})

test('the syntax colors are the ones the styles use', () => {
  expect([color('ink'), color('code-word'), color('code-text'), color('soft')]).toEqual([SYNTAX.ink, SYNTAX.word, SYNTAX.text, SYNTAX.quiet])
})

test('the icon uses the accent color', () => {
  expect(readFileSync(new URL('../src/app/icon.svg', import.meta.url), 'utf8')).toContain(color('accent'))
})
