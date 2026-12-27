import { expect, test } from "vitest";
import { leave, screen, takeIn, type Shelter } from "./main";

test("animals go into the first empty room", () => {
  const shelter: Shelter = { rooms: ["A1", "A2"], animals: {} };
  expect(takeIn(shelter, { name: "Bori", age: 3 })).toBe("A1");
  expect(takeIn(shelter, { name: "Kong", age: 0 })).toBe("A2");
  expect(takeIn(shelter, { name: "Dubu", age: null })).toBe("full");
  expect(screen(shelter)).toEqual(["A1: Bori, age 3", "A2: Kong, age 0"]);
});

test("a room is empty after an adoption", () => {
  const shelter: Shelter = { rooms: ["A1", "A2"], animals: {} };
  takeIn(shelter, { name: "Dubu", age: null });
  expect(screen(shelter)).toEqual(["A1: Dubu, age unknown", "A2: empty"]);
  leave(shelter, "A1");
  expect(screen(shelter)).toEqual(["A1: empty", "A2: empty"]);
});
