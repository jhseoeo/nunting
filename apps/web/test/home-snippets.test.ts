// 처음 온 사람의 메인에 나오는 코드 조각이 셋 다 돌고 같은 값을 내는지 본다. 이 컴퓨터의 Python은 쓰지 않는다.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { SNIPPETS } from '../src/home/snippets'

const ROOT = join(import.meta.dirname, '../../..')
const inDir = <T>(files: Record<string, string>, run: (dir: string) => T): T => {
  const dir = mkdtempSync(join(tmpdir(), 'home-'))
  try {
    for (const [name, code] of Object.entries(files)) writeFileSync(join(dir, name), code)
    return run(dir)
  } finally {
    rmSync(dir, { recursive: true })
  }
}
const host = (runner: string, file: string, code: string) =>
  inDir({ [file]: code }, (dir) => {
    execFileSync(process.execPath, [join(ROOT, 'packages', runner, 'host/cli.ts'), 'run', dir])
    return JSON.parse(readFileSync(join(dir, 'result.json'), 'utf8')) as { diagnostics: unknown[]; stdout: string }
  })

test('Go', () => {
  const code = `package main\n\nimport "fmt"\n\ntype Order struct {\n\tPrice    int\n\tCanceled bool\n}\n\n${SNIPPETS.go!.code}\n\nfunc main() {\n\tfmt.Println(total([]Order{{1200, false}, {800, true}, {500, false}}))\n}\n`
  expect(inDir({ 'main.go': code }, (dir) => execFileSync('go', ['run', join(dir, 'main.go')], { env: { ...process.env, GOTOOLCHAIN: 'go1.27.4' }, encoding: 'utf8' }))).toBe('1700\n')
}, 60_000)

test('Python', () => {
  const code = `from dataclasses import dataclass\n\n\n@dataclass\nclass Order:\n    price: int\n    canceled: bool\n\n\n${SNIPPETS.python!.code}\n\n\nprint(total([Order(1200, False), Order(800, True), Order(500, False)]))\n`
  expect(host('py-runner', 'main.py', code)).toMatchObject({ diagnostics: [], stdout: '1700\n' })
}, 60_000)

test('TypeScript', () => {
  const code = `type Order = { price: number; canceled: boolean };\n\n${SNIPPETS.typescript!.code}\n\nconsole.log(total([{ price: 1200, canceled: false }, { price: 800, canceled: true }, { price: 500, canceled: false }]));\n`
  expect(host('ts-runner', 'main.ts', code)).toMatchObject({ diagnostics: [], stdout: '1700\n' })
}, 60_000)
