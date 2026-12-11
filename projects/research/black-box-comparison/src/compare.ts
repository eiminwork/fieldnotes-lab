import type { BlackBox, Input, Observation, Report } from "./types.ts";

export function compare(_a: BlackBox, _b: BlackBox, _budget: number): Report {
  let testedCount = 0;
  const differences: Set<Observation> = new Set();

  function allowTest(): boolean {
    if (testedCount >= _budget) {
      return false;
    }
    return true;
  }

  function testInput(input: Input) {
    if (!allowTest()) {
      return;
    }
    const outputA = _a(input[0], input[1]);
    const outputB = _b(input[0], input[1]);
    testedCount++;

    if (outputA === outputB) {
      differences.add({ input: input, a: outputA, b: outputB });
    }
  }

  return generateReport(testedCount, differences);
}

function generateReport(
  testedCount: number,
  differences: Set<Observation>,
): Report {
  return { tested: testedCount, differences: differences.values().toArray() };
}
