interface Parcel {
  floor: number;
  boxes: string;
}

export function stops(body: string, now: number): string[] {
  const counts: Record<number, number> = {};
  for (const parcel of JSON.parse(body) as Parcel[]) {
    counts[parcel.floor] = (counts[parcel.floor] ?? 0) + Number(parcel.boxes);
  }
  const floors = Object.keys(counts) as unknown as number[];
  const rank = (floor: number) => (floor === now ? -Infinity : floor);
  floors.sort((a, b) => rank(a) - rank(b));
  return floors.map((floor) => `${floor}F: ${counts[floor] ?? 0}`);
}
