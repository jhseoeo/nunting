// 맞혔거나 끝냈다는 표시. 뜻은 늘 옆의 글자(맞음, 완료)가 말하므로 낭독기에는 읽히지 않는다. pop이면 튀어나오는 움직임이 한 번 나온다.
export function Check({ pop = false, className = 'w-7' }: { pop?: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 28 28" className={`check ${pop ? 'check-pop' : ''} ${className}`}>
      <circle cx="14" cy="14" r="14" />
      <path d="M8 14.6 12.3 19 20.4 9.8" />
    </svg>
  )
}
