// 검은 띠 끝에 감는 흰 테이프. 칸 하나가 단계(또는 레슨) 하나다. 몇 번째인지는 옆의 숫자가 말한다.
export function Tape({ total, done, current }: { total: number; done: (i: number) => boolean; current?: number }) {
  return (
    <span aria-hidden className="tape">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} data-filled={done(i) || undefined} data-current={i === current || undefined} />
      ))}
    </span>
  )
}
