// content/SCHEMA.md의 struct를 그대로 옮긴 zod 스키마. 모르는 필드가 있으면 실패한다(strictObject).
import { z } from 'zod'

const id = z.string().min(1)
const ids = z.array(id) // null은 안 된다 (SCHEMA.md: 비어 있으면 [])

export const TextSchema = z.strictObject({ ko: z.string(), en: z.string().optional() })

export const ConceptSchema = z.strictObject({ id, name: TextSchema })

export const PitfallSchema = z.strictObject({
  id,
  name: TextSchema,
  summary: TextSchema,
  concepts: ids,
  difficulty: z.number().int().min(1).max(3),
  kind: z.enum(['structure', 'idiom']),
})

// optional: 레슨을 끝낸 뒤 골라 푸는 쓰기 문제. 단계 수와 진도에 넣지 않는다.
// moreCards: card 바로 뒤에 이어 보여 줄 카드. 진도에는 카드가 몇 장이든 한 단계다 (learn/stepNumber.ts).
export const RoundSchema = z.strictObject({ id, concepts: ids, card: id, moreCards: ids.optional(), practice: ids, assessment: ids, optional: ids.optional() })
export const UnitSchema = z.strictObject({ id, title: TextSchema, rounds: z.array(RoundSchema) })
// outline: 목록에 보일 순서 (content/outline.ts). 회차는 id로 가리키고, 아직 없는 레슨은 이름만 적는다.
export const OutlineSchema = z.array(z.strictObject({ title: TextSchema, lessons: z.array(z.union([z.strictObject({ round: id }), z.strictObject({ soon: TextSchema })])).min(1) })).min(1)
export const CurriculumSchema = z.strictObject({ units: z.array(UnitSchema), outline: OutlineSchema.optional() })

// 답을 고르거나 연 뒤에 글을 줄여 주는 그림 (learn/Figure.tsx). 처음 코드의 값이라, 코드를 고치면 화면이 숨긴다.
// map: map 하나에서 키 여럿을 읽는다. cases: 같은 키를 서로 다른 map에서 읽는다. slice: 배열 하나를 slice 둘이 본다. cut: slice의 칸마다 번호를 적고, 자르는 식마다 어느 칸이 나오는지 보인다.
// vars: 선언한 변수마다 이름, 값, 타입. auto는 코드에 안 적어서 Go가 채운 칸이다. calls: name 함수의 at번째 줄(0부터)이 callee를 부른다. 줄마다 도는 순서가 붙는다. divide: 나눗셈마다 남은 것과 버린 것.
// io: name 함수를 한 번 호출할 때 매개변수마다 들어간 값과 돌려준 값. loop: 반복마다 한 줄. 칸은 heads의 식이 그때 가진 값이고, 안 간 칸은 빈 문자열이다. stop은 조건이 안 맞아 반복이 끝난 마지막 줄이다.
// heads와 out은 나온 값의 칸이고, focus는 눈여겨볼 칸(줄과 칸 번호, 0부터)이다. alt는 낭독기가 읽는 한 줄.
const focus = z.array(z.strictObject({ rows: z.array(z.number().int().min(0)).min(1), cols: z.array(z.number().int().min(0)).min(1) }))
export const FigureSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('map'), name: id, entries: z.array(z.tuple([z.string(), z.string()])), reads: z.array(z.strictObject({ key: z.string(), out: z.array(z.string()) })).min(1), heads: z.array(z.string()).min(1), focus, alt: TextSchema }),
  z.strictObject({ kind: z.literal('cases'), name: id, key: z.string(), cases: z.array(z.strictObject({ label: TextSchema, value: z.string().nullable(), out: z.array(z.string()) })).min(1), heads: z.array(z.string()).min(1), focus, alt: TextSchema }),
  z.strictObject({
    kind: z.literal('slice'),
    array: z.array(z.string()).min(1),
    views: z.tuple([z.strictObject({ name: id, from: z.number().int().min(0), to: z.number().int().min(1) }), z.strictObject({ name: id, from: z.number().int().min(0), to: z.number().int().min(1) })]),
    write: z.strictObject({ at: z.number().int().min(0), value: z.string() }),
    alt: TextSchema,
  }),
  z.strictObject({ kind: z.literal('cut'), name: id, array: z.array(z.string().min(1)).min(1), cuts: z.array(z.strictObject({ expr: z.string().min(1), from: z.number().int().min(0), to: z.number().int().min(1) })).min(1), alt: TextSchema }),
  z.strictObject({ kind: z.literal('vars'), vars: z.array(z.strictObject({ name: id, type: id, value: z.string().min(1), auto: z.enum(['type', 'value']).optional() })).min(1).max(4), alt: TextSchema }),
  z.strictObject({ kind: z.literal('calls'), name: id, lines: z.array(z.string().min(1)).min(1), at: z.number().int().min(0), callee: z.strictObject({ name: id, lines: z.array(z.string().min(1)).min(1) }), alt: TextSchema }),
  z.strictObject({ kind: z.literal('divide'), rows: z.array(z.strictObject({ type: id, expr: z.string().min(1), kept: z.string().min(1), dropped: z.string().optional() })).min(1), alt: TextSchema }),
  z.strictObject({ kind: z.literal('io'), name: id, ins: z.array(z.strictObject({ name: id, value: z.string().min(1) })).min(1), outs: z.array(z.string().min(1)).min(1), alt: TextSchema }),
  z.strictObject({ kind: z.literal('loop'), heads: z.array(z.string().min(1)).min(1), rows: z.array(z.array(z.string())).min(1), stop: z.array(z.string()).optional(), alt: TextSchema }).refine((f) => [...f.rows, ...(f.stop ? [f.stop] : [])].every((r) => r.length === f.heads.length), 'every row needs a cell per head'),
])

// 접어 두는 질문 (learn/Folds.tsx). 몰라도 풀 수 있는 것만 둔다: 왜 필요한지, 언제 쓰는지, 다른 방법. after: 답한 뒤에 나온다(정답을 말하는 질문).
export const FoldSchema = z.strictObject({ ask: TextSchema, answer: TextSchema, after: z.literal(true).optional() })
const folds = z.array(FoldSchema).min(1).optional()

export const IssueSchema = z.strictObject({
  kind: z.enum(['mismatch', 'practice']),
  pitfall: id.optional(), // 도감의 밑구조나 관례. 시킨 것과 평범하게 다른 곳이면 없고 대신 name을 적는다. 둘 중 하나만 있는지는 Go validate가 본다
  name: TextSchema.optional(), // pitfall이 없는 곳의 이름. 답을 연 뒤 도감 이름 자리에 나온다. 도감 횟수에는 넣지 않는다
  file: z.string().min(1),
  lines: z.tuple([z.number().int().min(1), z.number().int().min(1)]),
  alsoLines: z.array(z.strictObject({ file: z.string().min(1).optional(), line: z.number().int().min(1), why: z.string().min(1) })).optional(), // lines 밖에서 받아 줄 줄. file이 없으면 issue의 파일이다. why는 문제를 쓰는 사람의 메모라 화면에 싣지 않는다
  explanation: TextSchema,
  figure: FigureSchema.optional(), // 답을 연 뒤에 나온다
  shown: TextSchema.optional(), // 화면에 explanation 대신 보여 줄 한두 문장. 채점기는 그대로 explanation을 읽는다
  gradingNote: TextSchema.optional(), // 고친 것으로 치지 않을 반쪽 고침. 채점기에만 해설 뒤에 이어 보낸다(graderExplanation). 화면에 싣지 않는다
  instruction: TextSchema,
  folds, // 답을 연 뒤 해설 밑에 나온다. 그 전에는 화면에 보내지 않는다
  // 이 어긋난 곳 때문에 code/가 잘못 도는 때 하나. file은 examples/의 파일이고 단계마다 "> 출력"을 한 줄씩 찍는다. out은 검증기만 본다
  example: z.strictObject({ file: z.string().min(1), steps: z.array(z.strictObject({ does: TextSchema, out: z.string().min(1) })).min(1) }).optional(),
  trace: TextSchema.optional(), // 틀린 지시의 채점 글이 정답을 말해서 가려졌을 때 그 자리에 보여 줄, 따라가 볼 상황. 무엇이 나오는지는 묻기만 한다
  hiddenTests: z.array(z.string()).default([]), // mismatch는 1개 이상, practice는 없음(Go가 omitempty로 키를 뺀다). Go validate가 검사
})

// 고칠 것 없는 리뷰의 해설: 고칠 곳처럼 보이지만 이 요청에서는 맞는 줄과 그 이유.
export const CleanNoteSchema = z.strictObject({ file: z.string().min(1), lines: IssueSchema.shape.lines, explanation: TextSchema, folds })

export const ConditionSchema = z.strictObject({ pitfall: id, text: TextSchema, explanation: TextSchema, shown: IssueSchema.shape.shown, gradingNote: IssueSchema.shape.gradingNote, folds })

// 문법을 모르는 사람만 그 줄의 ?를 눌러 보는 한 줄 설명. file이 없으면 첫 파일이다.
export const HintSchema = z.strictObject({ file: z.string().min(1).optional(), line: z.number().int().min(1), text: TextSchema })

// 설명 카드에서 직접 해 볼 것 (learn/tries.ts). text: 그 줄의 따옴표 안을 바꿔 돌린다. delete, replace: 그 줄을 지우거나 with로 바꿔 컴파일 에러를 본다. restore: 처음 코드로 되돌려 돌린다.
export const TrySchema = z.discriminatedUnion('do', [
  z.strictObject({ do: z.literal('run') }),
  z.strictObject({ do: z.literal('text'), line: z.number().int().min(1) }),
  z.strictObject({ do: z.literal('delete'), line: z.number().int().min(1) }),
  z.strictObject({ do: z.literal('replace'), line: z.number().int().min(1), with: z.string().min(1) }),
  z.strictObject({ do: z.literal('restore') }),
])

// 돌린 뒤나 답을 고른 뒤 그 줄 밑에 매다는 값(card, quiz). expr은 그 줄에 적힌 그대로, value는 Go가 찍는 그대로다. file이 없으면 첫 파일이다. 실행 결과와 같은지는 파이프라인 검증이 본다.
export const ValueSchema = z.strictObject({ file: z.string().min(1).optional(), line: z.number().int().min(1), expr: z.string().min(1), value: z.string().min(1) })

const common = {
  id,
  status: z.enum(['candidate', 'approved']),
  concepts: ids,
  pitfalls: ids,
  prereqs: ids,
  prompt: TextSchema,
  figure: FigureSchema.optional(), // card와 quiz에서 고른 뒤에 나온다. 리뷰의 그림은 issue에 둔다
  hints: z.array(HintSchema).min(1).optional(),
  values: z.array(ValueSchema).min(1).optional(),
  folds,
  revision: z.number().int().min(2).optional(), // 같은 id에서 코드나 어긋난 곳을 바꾼 횟수 + 1. 없으면 1이다 (progress/results.ts의 answersNow)
  generated: z.strictObject({ model: z.string(), at: z.string() }).optional(),
}

// type마다 그 유형의 spec 키 하나만 있다.
export const ProblemSchema = z.discriminatedUnion('type', [
  z.strictObject({ ...common, type: z.literal('card'), card: z.strictObject({ intro: TextSchema.optional(), expectedOutput: z.string(), choices: z.array(z.string()).min(2).max(6).optional(), does: z.array(TextSchema).min(3).max(4).optional(), question: TextSchema.optional(), answer: z.number().int().min(0).optional(), tries: z.array(TrySchema).min(1).optional() }) }), // choices가 있으면 출력을, does가 있으면 말로 적은 답을 먼저 고르게 하고, 고른 뒤에 결과와 prompt를 보여 준다. question은 does와 함께 쓰는 질문이다. tries가 있으면 직접 돌려 보게 하고, prompt는 그 뒤에 보여 준다. intro는 그 전에도 보인다
  z.strictObject({
    ...common,
    type: z.literal('quiz'),
    // choices: 실행하면 무엇이 출력되는지. does: 무엇을 하는 코드인지(question이 있으면 그 질문의 답). 그때 나오는 출력은 expectedOutput에 적는다.
    quiz: z.union([
      z.strictObject({ choices: z.array(z.string()).min(2).max(6), answer: z.number().int().min(0), explanation: TextSchema }),
      z.strictObject({ does: z.array(TextSchema).min(3).max(4), question: TextSchema.optional(), expectedOutput: z.string().min(1), answer: z.number().int().min(0), explanation: TextSchema }),
    ]),
  }),
  z.strictObject({
    ...common,
    type: z.literal('write'),
    write: z.strictObject({ mode: z.enum(['blank', 'function']), explanation: TextSchema }),
  }),
  z.strictObject({
    ...common,
    type: z.literal('review'),
    review: z
      .strictObject({
        change: z.literal(true).optional(), // 파일 여럿을 건드린 변경. before/에 바뀌기 전의 파일이 있다
        request: TextSchema,
        summary: z.strictObject({
          choices: z.array(TextSchema).min(3).max(4),
          answer: z.number().int().min(0),
          explanation: TextSchema,
        }),
        issues: z.array(IssueSchema),
        clean: z.array(CleanNoteSchema).min(1).optional(),
      })
      // 고칠 것이 있거나(issues) 없거나(clean) 둘 중 하나다.
      .refine((r) => (r.issues.length > 0) !== (r.clean !== undefined), 'review needs either issues or clean'),
  }),
  z.strictObject({
    ...common,
    type: z.literal('brief'),
    brief: z.strictObject({ request: TextSchema, conditions: z.array(ConditionSchema).min(1).max(5) }),
  }),
])

export type Text = z.infer<typeof TextSchema>
export type Try = z.infer<typeof TrySchema>
export type Figure = z.infer<typeof FigureSchema>
export type Concept = z.infer<typeof ConceptSchema>
export type Pitfall = z.infer<typeof PitfallSchema>
export type Condition = z.infer<typeof ConditionSchema>
export type Fold = z.infer<typeof FoldSchema>
export type Issue = z.infer<typeof IssueSchema>
export type Round = z.infer<typeof RoundSchema>
export type Unit = z.infer<typeof UnitSchema>
export type Curriculum = z.infer<typeof CurriculumSchema>
export type Problem = z.infer<typeof ProblemSchema>
export type ProblemType = Problem['type']
