import { expect, test } from "vitest";
import { leave, screen, takeIn, type Shelter } from "./main";

test("an adopted animal's room is used again", () => {
  const shelter: Shelter = { rooms: ["A1"], animals: {} };
  takeIn(shelter, { name: "Bori", age: 3 });
  leave(shelter, "A1");
  expect(takeIn(shelter, { name: "Kong", age: 0 })).toBe("A1");
  expect(screen(shelter)).toEqual(["A1: Kong, age 0"]);
});

test("the first empty room comes first", () => {
  const shelter: Shelter = { rooms: ["A1", "A2", "A3"], animals: {} };
  takeIn(shelter, { name: "Bori", age: 3 });
  takeIn(shelter, { name: "Kong", age: 0 });
  leave(shelter, "A1");
  expect(takeIn(shelter, { name: "Dubu", age: null })).toBe("A1");
});
