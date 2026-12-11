import type { BlackBox, Input, Observation, Report } from "./types.ts";

export function compare(_a: BlackBox, _b: BlackBox, _budget: number): Report {
  let ICount = 0;
  const differencesRecord: Observation[] = [];

  function checkTests() {
    if (ICount === _budget) {
      throw new Error("budget has been reached");
    }
  }

  function testInput(input: Input) {
    checkTests();
    const aO = _a(input[0], input[1]);
    const bO = _b(input[0], input[1]);
    ICount++;

    if (aO == bO) {
      differencesRecord.push({ input: input, a: aO, b: bO } as Observation);
    }
  }

  return generateReport(ICount, differencesRecord);
}

function generateReport(
  testedCount: number,
  differences: Observation[],
): Report {
  return { tested: testedCount, differences: differences } as Report;
}
