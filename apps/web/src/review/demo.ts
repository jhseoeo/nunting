// 시안을 로컬에서 눌러 볼 때 쓰는 채점기 (PROLANG_GRADER=demo). AI를 부르지 않는다.
// 정답 줄에 쓴 지시에 고칠 거리가 될 만한 낱말이 하나라도 있으면 맞음, 없으면 거의다. 정답 줄이 아니면 틀림이다.
// 글을 지어내지 않고 비워 둔다. 그러면 화면이 정해 둔 안내를 보여 준다.
import type { ReviewGrader } from './ai.ts'

const TELLS = /ok|키|있는지|없|0|영|처음|먼저|첫|또|다시|중복|구분|존재|float64|나누기 전|끼리|뒤에서|마지막|최근/i

export const demoGrader: ReviewGrader = async (req) =>
  req.marks.map((m) => ({ id: m.id, verdict: m.target === null ? 'wrong' : TELLS.test(m.reason) ? 'correct' : 'partial', feedback: '' }))
