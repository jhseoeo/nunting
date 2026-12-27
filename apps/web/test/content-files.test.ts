// 콘텐츠 폴더에는 문제 파일만 있어야 한다. TypeScript 실행기를 여기서 바로 돌리면 이 컴퓨터의 경로가 적힌 tsconfig.json과 result.json이
// 남고(packages/ts-runner/host), 그대로 커밋된 적이 있다. 실행은 임시 폴더로 복사해서 한다.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { expect, test } from 'vitest'

const CODE = { go: '.go', typescript: '.ts', python: '.py', rust: '.rs' }
const JSON_FILES = ['concepts.json', 'curriculum.json', 'pitfalls.json', 'problem.json']

test.each(['../../content', 'test/fixtures/content'])('%s holds only lesson files', (root) => {
  const strays: string[] = []
  for (const [language, ext] of Object.entries(CODE)) {
    const dir = join(root, language)
    if (!existsSync(dir)) continue
    const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== '.DS_Store')
    expect(files.length, dir).toBeGreaterThan(0)
    for (const f of files) {
      const path = join(f.parentPath, f.name)
      if (extname(path) !== ext && !JSON_FILES.includes(basename(path))) strays.push(path)
      else if (/\/(Users|home)\/\w/.test(readFileSync(path, 'utf8'))) strays.push(`${path}: a path on someone's computer`)
    }
  }
  expect(strays).toEqual([])
})
