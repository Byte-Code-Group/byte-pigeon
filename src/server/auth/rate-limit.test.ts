import { expect, it } from "vitest";
import { allow } from "./rate-limit";

it("blocks after max attempts and reopens after the window", () => {
  for (let i = 0; i < 3; i++) expect(allow("k", 3, 1000, 0)).toBe(true);
  expect(allow("k", 3, 1000, 500)).toBe(false);
  expect(allow("k", 3, 1000, 1000)).toBe(true);
});
