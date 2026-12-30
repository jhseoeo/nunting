import { addStopChecks, compileStoppable, terminateLeavesWasmRunning } from '@prolang/runner/stop-checks'
import { readFile } from 'node:fs/promises'
import { describe, expect, test, vi } from 'vitest'
import { runWasi } from '../src/wasi'
import { fixture, fixtureBytes } from './helpers'

const checked = async (name: string) => compileStoppable(await fixtureBytes(name), true)

describe('stop checks', () => {
  // 같은 스레드에서 돌리므로, 스스로 멈추지 않으면 이 테스트는 끝나지 않는다.
  test.each(['loop', 'recover', 'channel', 'recursion', 'library'])('%s ends by itself at the time limit', async (kind) => {
    const r = await runWasi({ module: await checked('spin'), args: [kind], timeoutMs: 300 })
    expect(r).toMatchObject({ exitCode: -1, timedOut: true, truncated: false, stdout: 'start\n', stderr: '' })
    expect(r.durationMs).toBeGreaterThanOrEqual(300)
    expect(r.durationMs).toBeLessThan(1000)
  })

  test('programs that end give the same result as before', async () => {
    for (const [name, args] of [['hello', []], ['exit3', []], ['panic', []], ['stdin', []], ['args', ['-x', 'y']]] as const) {
      const { durationMs: _, ...plain } = await runWasi({ module: await fixture(name), args: [...args], timeoutMs: 5000 })
      const { durationMs: __, ...stoppable } = await runWasi({ module: await checked(name), args: [...args], timeoutMs: 5000 })
      expect(stoppable).toEqual(plain)
    }
    expect(await runWasi({ module: await checked('printforever'), args: [], maxOutputBytes: 1000, timeoutMs: 5000 })).toMatchObject({ truncated: true, timedOut: false })
  })

  test('only engines that cannot end a running wasm get them', async () => {
    expect(terminateLeavesWasmRunning()).toBe(false) // V8
    const names = async (needed?: boolean) => WebAssembly.Module.exports(await compileStoppable(await fixtureBytes('hello'), needed)).map((e) => e.name)
    expect(await names()).not.toContain('__stop_table')
    expect(await names(true)).toContain('__stop_table')
  })

  test('wasm they cannot read runs without them', async () => {
    // (func (export "f") (drop (ref.i31 (i32.const 0)))) : 0xfb로 시작하는 GC 명령은 읽지 않는다.
    const gc = Uint8Array.from([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 7, 5, 1, 1, 102, 0, 0, 10, 9, 1, 7, 0, 0x41, 0, 0xfb, 28, 0x1a, 0x0b])
    expect(() => addStopChecks(gc)).toThrow('unknown wasm instruction 0xfb')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(WebAssembly.Module.exports(await compileStoppable(gc, true))).toEqual([{ name: 'f', kind: 'function' }])
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
  })

  test('large modules stay valid', async () => {
    const link = await readFile(new URL('../../../toolchain/go/dist/go1.27.4/link.wasm', import.meta.url))
    expect(WebAssembly.validate(addStopChecks(new Uint8Array(link)) as BufferSource)).toBe(true)
  })
})
