// 멈춤 검사를 넣은 Python을 Node에서 같은 스레드로 돌린다. 스스로 멈추지 않으면 이 테스트는 끝나지 않는다.
import { addStopChecks, onStopCheck } from '@prolang/runner/stop-checks'
import { readFileSync } from 'node:fs'
import { startPython, warm } from '../host/pyodide.ts'
import type { Python } from '../src/python.ts'

const LIMIT = 300
let deadline = Infinity
let checked: WebAssembly.Module

beforeAll(async () => {
  await warm()
  checked = await WebAssembly.compile(addStopChecks(new Uint8Array(readFileSync(new URL(import.meta.resolve('pyodide/pyodide.asm.wasm'))))) as BufferSource)
})

// Pyodide가 wasm을 띄우는 자리에 검사를 넣은 것을 대신 준다.
async function start(): Promise<Python> {
  const { instantiate } = WebAssembly
  deadline = Infinity
  const stoppable = async (source: BufferSource | WebAssembly.Module, imports?: WebAssembly.Imports) => {
    if (source instanceof WebAssembly.Module || source.byteLength < 1_000_000) return instantiate(source as BufferSource, imports)
    const instance = await instantiate(checked, imports)
    onStopCheck(instance, () => {
      if (performance.now() > deadline) throw new Error('time limit exceeded')
    })
    return { module: checked, instance }
  }
  WebAssembly.instantiate = stoppable as typeof instantiate
  try {
    return await startPython()
  } finally {
    WebAssembly.instantiate = instantiate
  }
}

type Seen = { stdout: string; stderr: string; tests: { name: string; passed: boolean }[]; ended: 'time limit exceeded' | number; ms: number }

async function exec(main: string, tests?: string, limit = LIMIT): Promise<Seen> {
  const python = await start()
  const seen: Seen = { stdout: '', stderr: '', tests: [], ended: -1, ms: 0 }
  const hooks = { output: (stream: 'stdout' | 'stderr', chunk: string) => void (seen[stream] += chunk), test: ({ name, passed }: { name: string; passed: boolean }) => void seen.tests.push({ name, passed }), truncated: () => {} }
  const files = [{ name: 'main.py', content: main }]
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {}) // Pyodide가 예외를 보고 하는 말
  const t0 = performance.now()
  deadline = t0 + limit
  try {
    seen.ended = tests === undefined ? python.run(files, 65536, hooks) : python.test(files, [{ name: 'test_main.py', content: tests }], 65536, hooks)
  } catch (e) {
    seen.ended = (e as Error).message as Seen['ended']
  }
  seen.ms = performance.now() - t0
  quiet.mockRestore()
  return seen
}

// 다른 반복은 e2e가 브라우저에서 본다. 여기는 예외를 잡으려는 코드만 둔다.
const LOOPS = {
  'a loop inside try': 'def spin():\n    while True:\n        pass\n\n\nwhile True:\n    try:\n        spin()\n    except BaseException:\n        print("caught")\n    finally:\n        print("finally")\n',
  'a callback from C': 'def spin(x):\n    while True:\n        pass\n\n\ntry:\n    sorted([2, 1], key=spin)\nexcept BaseException:\n    print("caught")\n',
}

describe('stop checks in Python', () => {
  test.each(Object.entries(LOOPS))('%s ends at the time limit and cannot be caught', async (_name, code) => {
    const r = await exec(`print("start")\n${code}`)
    expect(r).toMatchObject({ ended: 'time limit exceeded', stdout: 'start\n', stderr: '' })
    expect(r.ms).toBeGreaterThanOrEqual(LIMIT)
    expect(r.ms).toBeLessThan(LIMIT + 1500)
  })

  test('pytest: the tests before the loop keep their results', async () => {
    const r = await exec('def spin():\n    while True:\n        pass\n', 'import pytest\n\nfrom main import spin\n\n\ndef test_a():\n    assert True\n\n\ndef test_spins():\n    with pytest.raises(BaseException):\n        spin()\n\n\ndef test_later():\n    assert True\n')
    expect(r).toMatchObject({ ended: 'time limit exceeded', tests: [{ name: 'test_a', passed: true }] })
  })

  test('pytest runs to the end when nothing spins', async () => {
    const r = await exec('def add(a, b):\n    return a + b\n', 'from main import add\n\n\ndef test_a():\n    assert add(1, 2) == 3\n\n\ndef test_b():\n    assert add(1, 2) == 4\n', 20_000)
    expect(r).toMatchObject({ ended: 1, tests: [{ name: 'test_a', passed: true }, { name: 'test_b', passed: false }] })
  })
})
