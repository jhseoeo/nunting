// 설명 카드에서 해 볼 것(tries)을 했는지. 방금 돌린 것 하나로 정한다. 시킨 글자와 똑같이 고쳤는지는 보지 않는다.
import type { RunOutcome } from '@prolang/runner'
import type { Try } from '../content/schema.ts'

export type TryRun = { content: string; outcome: RunOutcome }

function met(t: Try, original: string, expected: string, { content, outcome }: TryRun): boolean {
  const ran = outcome.kind === 'executed' && outcome.exec.exitCode === 0
  const edited = content !== original
  switch (t.do) {
    case 'run':
      return ran
    case 'text':
      return ran && edited && outcome.exec.stdout.trim() !== '' && outcome.exec.stdout !== expected
    case 'delete':
    case 'replace': {
      const line = original.split('\n')[t.line - 1]!.trim()
      return outcome.kind === 'compile-error' && !content.split('\n').some((l) => l.trim() === line)
    }
    case 'restore':
      return ran && !edited
  }
}

// 다 한 개수. 한 번 돌려서 이어지는 둘을 다 했으면 둘 다 센다(처음부터 글자를 바꾸고 돌린 사람).
export function triesDone(tries: Try[], done: number, original: string, expected: string, run: TryRun): number {
  let n = done
  while (n < tries.length && met(tries[n]!, original, expected, run)) n++
  return n
}
