import { expect, it } from "vitest";
import { formatPeople, formatPercent } from "./format";

it("formats people and percentages in Portuguese", () => {
  expect(formatPeople(1)).toBe("1 pessoa");
  expect(formatPeople(4820)).toBe("4.820 pessoas");
});

it("does not round failures away", () => {
  expect(formatPercent(4819, 4820)).toBe("99%");
  expect(formatPercent(1, 4820)).toBe("1%");
  expect(formatPercent(0, 0)).toBe("0%");
  expect(formatPercent(5, 5)).toBe("100%");
});
