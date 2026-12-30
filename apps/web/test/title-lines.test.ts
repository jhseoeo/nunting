import { expect, test } from 'vitest'
import { titleLines, titleWidth } from '../src/components/titleLines'

test('short titles stay on one line, long ones break after a particle', () => {
  expect(titleLines('읽는 도장')).toEqual(['읽는 도장'])
  expect(titleLines('AI가 짠 코드, 읽을 줄 아세요?')).toEqual(['AI가 짠 코드,', '읽을 줄 아세요?'])
  expect(titleLines('지난 주말에 빌린 소설은 생각보다 짧았다')).toEqual(['지난 주말에 빌린 소설은', '생각보다 짧았다'])
  expect(titleLines('새 언어를 다 배우지 않아도 AI가 짠 코드에서 어긋난 줄을 짚는다')).toHaveLength(3)
})

test('the width follows the widest line', () => {
  expect(titleWidth(['가나다라', '가'])).toBeCloseTo(3.68)
  expect(titleWidth(['A가 나'])).toBeLessThan(titleWidth(['가가가나']))
})
