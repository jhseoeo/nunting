import { expect, test } from 'vitest'
import { carryLines, sameLines } from '@/code/origin'

const base = ['a', '\tv := user[name]', '\tif v != 0 {', '\t\tm = v', '\t}']
const go = (after: string[]) => carryLines(sameLines(base.length), base, after)

test('typing inside a line keeps it', () => expect(go(['a', '\tv := user[name]', '\tif v != 1 {', '\t\tm = v', '\t}'])).toEqual([1, 2, 3, 4, 5]))
test('a new line above pushes the lines down', () => expect(go(['x', ...base])).toEqual([null, 1, 2, 3, 4, 5]))
test('Enter at the end of a line', () => expect(go(['a', '\tv := user[name]', '\t', '\tif v != 0 {', '\t\tm = v', '\t}'])).toEqual([1, 2, null, 3, 4, 5]))
test('a deleted line does not hand its number to the next one', () => expect(go(['a', '\tif v != 0 {', '\t\tm = v', '\t}'])).toEqual([1, 3, 4, 5]))
test('joining two lines keeps the first', () => expect(go(['a', '\tv := user[name] if v != 0 {', '\t\tm = v', '\t}'])).toEqual([1, 2, 4, 5]))
test('pasting a whole fixed version', () => expect(go(['a', '\tv, ok := user[name]', '\tif ok {', '\t\tm = v', '\t}'])).toEqual([1, 2, 3, 4, 5]))
test('edits add up', () => {
  const one = ['x', ...base]
  const two = ['x', 'a', '\tif v != 0 {', '\t\tm = v', '\t}']
  expect(carryLines(carryLines(sameLines(5), base, one), one, two)).toEqual([null, 1, 3, 4, 5])
})
test('emptying the file drops every line', () => expect(go([''])).toEqual([null]))
test('a comment typed before a line leaves the number on the line', () => {
  const typed = ['a', '\t// look upv := user[name]', ...base.slice(2)]
  const split = ['a', '\t// look up', '\tv := user[name]', ...base.slice(2)]
  const one = carryLines(sameLines(5), base, typed, base)
  expect(one).toEqual([1, 2, 3, 4, 5])
  expect(carryLines(one, typed, split, base)).toEqual([1, null, 2, 3, 4, 5])
})
