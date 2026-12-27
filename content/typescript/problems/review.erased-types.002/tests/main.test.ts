import { expect, test } from "vitest";
import { stops } from "./main";

test("boxes for the same floor are added up", () => {
  const body =
    '[{"floor": 12, "boxes": "1"}, {"floor": 3, "boxes": "2"}, {"floor": 3, "boxes": "10"}]';
  expect(stops(body, 3)).toEqual(["3F: 12", "12F: 1"]);
});

test("no boxes for the floor the driver is on", () => {
  const body = '[{"floor": 9, "boxes": "4"}, {"floor": 2, "boxes": "1"}]';
  expect(stops(body, 5)).toEqual(["2F: 1", "9F: 4"]);
});
