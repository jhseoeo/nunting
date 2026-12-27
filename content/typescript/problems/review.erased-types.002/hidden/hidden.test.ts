import { expect, test } from "vitest";
import { stops } from "./main";

test("the floor the driver is on comes first", () => {
  const body =
    '[{"floor": 2, "boxes": "1"}, {"floor": 15, "boxes": "3"}, {"floor": 7, "boxes": "2"}, {"floor": 15, "boxes": "1"}]';
  expect(stops(body, 7)).toEqual(["7F: 2", "2F: 1", "15F: 4"]);
  expect(stops(body, 15)).toEqual(["15F: 4", "2F: 1", "7F: 2"]);
});
