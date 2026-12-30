export function fee(total: number): number {
  return total > 30 ? 0 : 5;
}
