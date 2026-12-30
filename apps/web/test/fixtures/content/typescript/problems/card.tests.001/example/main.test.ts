import { expect, test } from "vitest";
import { fee } from "./main";

test("free above 30", () => {
  expect(fee(40)).toBe(0);
});

test("free at 30", () => {
  expect(fee(30)).toBe(0);
});
