// 시안을 로컬에서 눌러 볼 때 쓰는 채점기 (PROLANG_GRADER=demo). AI를 부르지 않는다.
// 조건의 낱말(앞 두 글자)이 둘 이상 든 줄이 있으면 맞음, 하나면 거의, 없으면 놓침이다. 글은 지어내지 않고 비워 둔다.
import type { BriefConditionVerdict, BriefGrader } from './ai.ts'

const stems = (text: string) => new Set((text.match(/[가-힣]{2,}|[a-z]{2,}/gi) ?? []).map((w) => (/[가-힣]/.test(w) ? w.slice(0, 2) : w.toLowerCase())))

export const demoBriefGrader: BriefGrader = async (req) =>
  req.conditions.map((c, condition): BriefConditionVerdict => {
    const key = stems(c.text)
    const hits = req.lines.map((l) => [...stems(l)].filter((s) => key.has(s)).length)
    const best = Math.max(...hits)
    return best === 0 ? { condition, verdict: 'missed', line: null, feedback: '' } : { condition, verdict: best > 1 ? 'covered' : 'partial', line: hits.indexOf(best) + 1, feedback: '' }
  })
