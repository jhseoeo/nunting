// WebKit(Safari, iPhone과 iPad의 모든 브라우저)은 wasm 안에서 계산만 하는 반복을 worker.terminate()로 끝내지 못한다.
// 화면에는 멈춘 것으로 보이지만 탭을 닫을 때까지 코어 하나가 계속 돈다. 그래서 wasm이 스스로 시간을 묻고 끝나게 고친다.
//
// 끝나지 않으려면 반복문(loop)의 머리나, 자기 자신을 다시 부를 수 있는 함수의 첫머리를 되풀이해서 지나야 한다.
// 그 자리마다 세는 명령을 넣고 EVERY번마다 밖의 함수를 부른다. 그 함수가 예외를 던지면 wasm 전체가 풀려 나온다.
// Go의 recover와 Python의 except는 wasm 안의 일이라 이 예외를 잡지 못한다.
//
// 밖의 함수는 새 table의 한 칸(__stop_table)에 둔다. import로 더하면 있던 함수의 번호가 모두 밀린다.

const EVERY = 65536
const TABLE = '__stop_table'

type ImportedFunction = (...args: unknown[]) => unknown

/**
 * 이 엔진이 도는 wasm을 terminate()로 끝내지 못하는가. 브라우저 이름이 아니라 JavaScript 엔진(JavaScriptCore)을 본다.
 * 에러에 line을 붙이는 엔진은 JavaScriptCore뿐이고(V8에는 없고 SpiderMonkey는 lineNumber다), iPhone의 Chrome도 가려낸다.
 * 잘못 켜지면 코드가 조금 느려지고, 잘못 꺼지면 terminate()만 쓰던 때와 같다. 어느 쪽이든 실행은 된다.
 */
export function terminateLeavesWasmRunning(): boolean {
  return 'line' in new Error()
}

/** 필요한 브라우저에서만 멈춤 검사를 넣어 컴파일한다. 넣지 못하면 원래 wasm을 컴파일한다. */
export async function compileStoppable(wasm: Uint8Array, needed = terminateLeavesWasmRunning()): Promise<WebAssembly.Module> {
  if (needed) {
    try {
      return await WebAssembly.compile(addStopChecks(wasm) as BufferSource)
    } catch (e) {
      console.warn('stop checks are off:', e)
    }
  }
  return WebAssembly.compile(wasm as BufferSource)
}

/** 검사를 넣은 모듈이면 poll을 붙인다. 돌리기 전에 부른다. 넣지 않은 모듈에는 아무 일도 하지 않는다. */
export function onStopCheck(instance: WebAssembly.Instance, poll: () => void): void {
  const table = instance.exports[TABLE] as WebAssembly.Table | undefined
  table?.set(0, asWasmFunction(poll))
}

// table에는 wasm 함수만 넣을 수 있다. 받은 함수를 그대로 내보내는 가장 작은 모듈: (import "m" "f" (func)) (export "f" (func 0))
function asWasmFunction(f: () => void): ImportedFunction {
  const bytes = [0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 2, 7, 1, 1, 109, 1, 102, 0, 0, 7, 5, 1, 1, 102, 0, 0]
  const instance = new WebAssembly.Instance(new WebAssembly.Module(new Uint8Array(bytes)), { m: { f } })
  return instance.exports.f as ImportedFunction
}

// ---- wasm 읽기 ----

const SECTION = { type: 1, import: 2, function: 3, table: 4, global: 6, export: 7, element: 9, code: 10 } as const
// 구역이 놓이는 순서. 번호 순서와 다르다: tag(13)는 memory 뒤, data count(12)는 code 앞이다.
const SECTION_ORDER = [1, 2, 3, 4, 5, 13, 6, 7, 8, 9, 12, 10, 11]

class Reader {
  readonly bytes: Uint8Array
  at: number
  readonly end: number

  constructor(bytes: Uint8Array, at: number, end: number) {
    this.bytes = bytes
    this.at = at
    this.end = end
  }

  u8(): number {
    if (this.at >= this.end) throw new Error('truncated wasm')
    return this.bytes[this.at++]!
  }

  u32(): number {
    let value = 0
    for (let scale = 1; ; scale *= 128) {
      const byte = this.u8()
      value += (byte & 0x7f) * scale
      if (byte < 0x80) return value
    }
  }

  skip(n: number): void {
    this.at += n
    if (this.at > this.end) throw new Error('truncated wasm')
  }

  skipLeb(): void {
    while (this.u8() >= 0x80);
  }

  skipName(): void {
    this.skip(this.u32())
  }

  // value type, heap type, block type
  skipType(): void {
    const first = this.bytes[this.at]
    if (first === 0x63 || first === 0x64) this.at++ // (ref null ht), (ref ht)
    this.skipLeb()
  }

  skipLimits(): void {
    const flags = this.u8()
    this.skipLeb()
    if (flags & 1) this.skipLeb()
  }

  private skipMemarg(): void {
    if (this.u32() & 0x40) this.skipLeb() // 메모리 번호가 따로 적혀 있다
    this.skipLeb()
  }

  // 상수식. ref.func로 꺼낸 함수를 알려 준다.
  constExpr(onFunction: (f: number) => void): void {
    for (;;) {
      const op = this.u8()
      if (op === 0x0b) return
      if (op === 0xd2) onFunction(this.u32())
      else this.skipOperands(op)
    }
  }

  // 명령 하나의 뒤에 붙는 값. 모르는 명령이면 던진다: 길이를 짐작하면 뒤를 모두 잘못 읽는다.
  skipOperands(op: number): void {
    if (op >= 0x45 && op <= 0xc4) return // 수의 비교, 계산, 변환
    if (op >= 0x28 && op <= 0x3e) return this.skipMemarg() // load, store
    if (op >= 0x20 && op <= 0x26) return this.skipLeb() // local, global, table
    switch (op) {
      case 0x00: case 0x01: case 0x05: case 0x0a: case 0x0b: case 0x0f: // unreachable, nop, else, throw_ref, end, return
      case 0x19: case 0x1a: case 0x1b: // catch_all, drop, select
      case 0xd1: case 0xd3: case 0xd4: // ref.is_null, ref.eq, ref.as_non_null
        return
      case 0x02: case 0x03: case 0x04: case 0x06: case 0xd0: // block, loop, if, try, ref.null
        return this.skipType()
      case 0x07: case 0x08: case 0x09: case 0x18: // catch, throw, rethrow, delegate
      case 0x0c: case 0x0d: case 0xd5: case 0xd6: // br, br_if, br_on_null, br_on_non_null
      case 0x10: case 0x12: case 0x14: case 0x15: case 0xd2: // call, return_call, call_ref, return_call_ref, ref.func
      case 0x3f: case 0x40: case 0x41: case 0x42: // memory.size, memory.grow, i32.const, i64.const
        return this.skipLeb()
      case 0x11: case 0x13: // call_indirect, return_call_indirect
        this.skipLeb()
        return this.skipLeb()
      case 0x0e: // br_table
        for (let n = this.u32() + 1; n > 0; n--) this.skipLeb()
        return
      case 0x1c: // select t*
        for (let n = this.u32(); n > 0; n--) this.skipType()
        return
      case 0x1f: // try_table
        this.skipType()
        for (let n = this.u32(); n > 0; n--) {
          if (this.u8() < 2) this.skipLeb()
          this.skipLeb()
        }
        return
      case 0x43:
        return this.skip(4) // f32.const
      case 0x44:
        return this.skip(8) // f64.const
      case 0xfc: {
        const sub = this.u32()
        if (sub <= 7) return // 넘치면 자르는 변환
        if (sub === 8 || sub === 10 || sub === 12 || sub === 14) this.skipLeb() // memory.init, memory.copy, table.init, table.copy
        if (sub <= 17) return this.skipLeb()
        break
      }
      case 0xfd: {
        // SIMD
        const sub = this.u32()
        if (sub <= 11 || sub === 92 || sub === 93) return this.skipMemarg()
        if (sub === 12 || sub === 13) return this.skip(16)
        if (sub >= 21 && sub <= 34) return this.skip(1)
        if (sub >= 84 && sub <= 91) {
          this.skipMemarg()
          return this.skip(1)
        }
        if (sub <= 275) return
        break
      }
    }
    throw new Error(`unknown wasm instruction 0x${op.toString(16)}`)
  }
}

function u32(n: number): number[] {
  const out: number[] = []
  do {
    const low = n % 128
    n = Math.floor(n / 128)
    out.push(n > 0 ? low | 0x80 : low)
  } while (n > 0)
  return out
}

function i32(n: number): number[] {
  const out: number[] = []
  for (;;) {
    const low = n & 0x7f
    n >>= 7
    if ((n === 0 && !(low & 0x40)) || (n === -1 && low & 0x40)) return [...out, low]
    out.push(low | 0x80)
  }
}

// ---- 되부를 수 있는 함수 ----

// 부르는 관계(calls[f] = f가 부르는 함수들)에서 고리에 든 함수를 고른다. Tarjan의 강한 연결 요소를 재귀 없이 구한다.
function findRecursive(calls: number[][]): boolean[] {
  const recursive = calls.map((to, f) => to.includes(f))
  const order = new Int32Array(calls.length).fill(-1)
  const low = new Int32Array(calls.length)
  const onStack = new Uint8Array(calls.length)
  const stack: number[] = []
  let next = 0
  const enter = (f: number) => {
    order[f] = low[f] = next++
    stack.push(f)
    onStack[f] = 1
    return { f, i: 0 }
  }
  for (let root = 0; root < calls.length; root++) {
    if (order[root]! >= 0) continue
    const path = [enter(root)]
    while (path.length > 0) {
      const top = path.at(-1)!
      const { f } = top
      if (top.i < calls[f]!.length) {
        const to = calls[f]![top.i++]!
        if (order[to]! < 0) path.push(enter(to))
        else if (onStack[to]) low[f] = Math.min(low[f]!, order[to]!)
        continue
      }
      path.pop()
      const parent = path.at(-1)
      if (parent) low[parent.f] = Math.min(low[parent.f]!, low[f]!)
      if (low[f] !== order[f]) continue
      const group = stack.splice(stack.lastIndexOf(f))
      for (const g of group) {
        onStack[g] = 0
        if (group.length > 1) recursive[g] = true
      }
    }
  }
  return recursive
}

// ---- 검사 넣기 ----

type Section = { id: number; at: number; end: number }
type Body = { index: number; at: number; end: number; start: number; loops: number[] }

/** 멈춤 검사를 넣은 wasm을 새로 만든다. 읽지 못하는 곳이 있으면 던진다. */
export function addStopChecks(wasm: Uint8Array): Uint8Array {
  const sections: Section[] = []
  for (const r = new Reader(wasm, 8, wasm.length); r.at < wasm.length; ) {
    const id = r.u8()
    const size = r.u32()
    sections.push({ id, at: r.at, end: r.at + size })
    r.skip(size)
  }
  const read = (id: number) => {
    const s = sections.find((x) => x.id === id)
    return s && new Reader(wasm, s.at, s.end)
  }
  const count = (id: number) => read(id)?.u32() ?? 0

  // import한 것이 번호를 먼저 차지한다.
  let tables = count(SECTION.table)
  let globals = count(SECTION.global)
  const typeOf: number[] = [] // 함수 번호 → 형
  const imports = read(SECTION.import)
  for (let n = imports?.u32() ?? 0; imports && n > 0; n--) {
    imports.skipName()
    imports.skipName()
    const kind = imports.u8()
    if (kind === 0) typeOf.push(imports.u32())
    else if (kind === 1) {
      imports.skipType()
      imports.skipLimits()
      tables++
    } else if (kind === 2) imports.skipLimits()
    else if (kind === 3) {
      imports.skipType()
      imports.u8()
      globals++
    } else if (kind === 4) {
      imports.u8()
      imports.skipLeb()
    } else throw new Error(`unknown wasm import ${kind}`)
  }
  const imported = typeOf.length
  const functions = read(SECTION.function)
  for (let n = functions?.u32() ?? 0; functions && n > 0; n--) typeOf.push(functions.u32())

  // 번호로 부르는 것(call_indirect)은 누구를 부르는지 알 수 없다. 꺼내 쓴 적이 있고 형이 같은 함수 모두로 본다.
  const taken = new Set<number>()
  const take = (f: number) => void taken.add(f)
  const elements = read(SECTION.element)
  for (let n = elements?.u32() ?? 0; elements && n > 0; n--) {
    const flags = elements.u32()
    const asExprs = (flags & 4) !== 0
    if (!(flags & 1)) {
      if (flags & 2) elements.skipLeb()
      elements.constExpr(take)
    }
    if (flags & 3) {
      if (asExprs) elements.skipType()
      else elements.u8()
    }
    for (let k = elements.u32(); k > 0; k--) {
      if (asExprs) elements.constExpr(take)
      else take(elements.u32())
    }
  }

  const code = read(SECTION.code)
  if (!code) throw new Error('no code in wasm')
  const bodies: Body[] = []
  const calls: number[][] = typeOf.map(() => [])
  const calledTypes = new Map<number, Set<number>>()
  for (let n = code.u32(), index = imported; n > 0; n--, index++) {
    const size = code.u32()
    const { at } = code
    const end = at + size
    code.skip(size)
    const r = new Reader(wasm, at, end)
    for (let k = r.u32(); k > 0; k--) {
      r.skipLeb()
      r.skipType()
    }
    const start = r.at
    const loops: number[] = []
    const direct = new Set<number>()
    const types = new Set<number>()
    while (r.at < end) {
      const op = r.u8()
      if (op === 0x03) {
        r.skipType()
        loops.push(r.at)
      } else if (op === 0x10 || op === 0x12) direct.add(r.u32())
      else if (op === 0x11 || op === 0x13) {
        types.add(r.u32())
        r.skipLeb()
      } else if (op === 0x14 || op === 0x15) types.add(r.u32())
      else if (op === 0xd2) take(r.u32())
      else r.skipOperands(op)
    }
    calls[index] = [...direct]
    calledTypes.set(index, types)
    bodies.push({ index, at, end, start, loops })
  }
  const takenByType = new Map<number, number[]>()
  for (const f of taken) {
    const type = typeOf[f]!
    const same = takenByType.get(type)
    if (same) same.push(f)
    else takenByType.set(type, [f])
  }
  for (const [f, types] of calledTypes) for (const t of types) for (const g of takenByType.get(t) ?? []) calls[f]!.push(g)
  const recursive = findRecursive(calls)

  // 새 항목은 구역의 끝에 붙여서 있던 번호를 그대로 둔다.
  const [type, table, left] = [count(SECTION.type), tables, globals]
  const name = [...new TextEncoder().encode(TABLE)]
  const added = new Map<number, number[]>([
    [SECTION.type, [0x60, 0, 0]], // (func)
    [SECTION.table, [0x70, 0x00, 1]], // funcref 한 칸
    [SECTION.global, [0x7f, 0x01, 0x41, ...i32(EVERY), 0x0b]], // (global (mut i32) (i32.const EVERY))
    [SECTION.export, [name.length, ...name, 0x01, ...u32(table)]],
  ])
  // if (--left === 0) { left = EVERY; table[0]() }
  const check = Uint8Array.from([
    ...[0x23, ...u32(left), 0x41, 1, 0x6b, 0x24, ...u32(left)],
    ...[0x23, ...u32(left), 0x45, 0x04, 0x40],
    ...[0x41, ...i32(EVERY), 0x24, ...u32(left)],
    ...[0x41, 0, 0x11, ...u32(type), ...u32(table), 0x0b],
  ])

  const codeParts: Uint8Array[] = [Uint8Array.from(u32(bodies.length))]
  for (const { index, at, end, start, loops } of bodies) {
    const points = recursive[index] ? [start, ...loops] : loops
    codeParts.push(Uint8Array.from(u32(end - at + points.length * check.length)))
    let from = at
    for (const point of points) {
      codeParts.push(wasm.subarray(from, point), check)
      from = point
    }
    codeParts.push(wasm.subarray(from, end))
  }

  const contents = new Map<number, Uint8Array[]>([[SECTION.code, codeParts]])
  for (const [id, item] of added) {
    const r = read(id)
    const n = r?.u32() ?? 0
    contents.set(id, [Uint8Array.from(u32(n + 1)), ...(r ? [wasm.subarray(r.at, r.end)] : []), Uint8Array.from(item)])
    if (r) continue
    const later = sections.findIndex((s) => s.id !== 0 && SECTION_ORDER.indexOf(s.id) > SECTION_ORDER.indexOf(id))
    sections.splice(later < 0 ? sections.length : later, 0, { id, at: 0, end: 0 })
  }
  const parts: Uint8Array[] = [wasm.subarray(0, 8)]
  for (const { id, at, end } of sections) {
    const content = (id !== 0 && contents.get(id)) || [wasm.subarray(at, end)]
    parts.push(Uint8Array.from([id, ...u32(size(content))]))
    for (const p of content) parts.push(p) // 수만 조각이라 한 번에 펼쳐 넘기면 WebKit이 스택이 찼다고 한다
  }
  return concat(parts)
}

const size = (parts: Uint8Array[]) => parts.reduce((sum, p) => sum + p.length, 0)

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(size(parts))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}
