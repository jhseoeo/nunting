export interface Animal {
  name: string;
  age: number | null;
}

export interface Shelter {
  rooms: string[];
  animals: Record<string, Animal | undefined>;
}

export function takeIn(shelter: Shelter, animal: Animal): string {
  const free = shelter.rooms.find(
    (room) => shelter.animals[room] === undefined,
  );
  if (free === undefined) return "full";
  shelter.animals[free] = animal;
  return free;
}

export function leave(shelter: Shelter, room: string): void {
  shelter.animals[room] = undefined;
}

export function screen(shelter: Shelter): string[] {
  return shelter.rooms.map((room) => {
    const animal = shelter.animals[room];
    if (animal === undefined) return `${room}: empty`;
    return `${room}: ${animal.name}, age ${animal.age ?? "unknown"}`;
  });
}
