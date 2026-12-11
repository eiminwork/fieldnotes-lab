import type { BlackBox, Input, Observation, Report } from "./types.ts";

export function compare(_a: BlackBox, _b: BlackBox, _budget: number): Report {
  let testedCount = 0;
  const records: Map<string, Observation> = new Map();
  const differences: Map<string, Observation> = new Map();
  const LOWERBOUND = -1000000;
  const UPPERBOUND = 1000000;

  function allowTest(): boolean {
    return testedCount < _budget;
  }

  function checkDuplication(input: Input): boolean {
    return records.has(createKey(input[0], input[1]));
  }

  function createKey(inputA: number, inputB: number): string {
    return `${inputA}-${inputB}`;
  }

  function testInput(input: Input) {
    if (!allowTest()) return;

    //Input validation
    if (!Number.isInteger(input[0]) || !Number.isInteger(input[1]))
      throw new Error("The inputs are not the correct type");

    //Input range validation
    if (
      input[0] < LOWERBOUND ||
      input[0] > UPPERBOUND ||
      input[1] < LOWERBOUND ||
      input[1] > UPPERBOUND
    )
      throw new Error("the inputs are under -1 000 000 and above 1 000 000 ");

    //Check 1. We must check if there is not already a record of the input combination..
    if (checkDuplication(input)) return;

    //We run the test
    const outputA = _a(input[0], input[1]);
    const outputB = _b(input[0], input[1]);
    testedCount++;

    //the key is a comb of the input
    records.set(createKey(input[0], input[1]), {
      input: input,
      a: outputA,
      b: outputB,
    });
  }

  // Here is where the main loop starts
  while (allowTest()) {
    // how about we test a input. THEN we check for patterns  each time with different inputs depending on the outcome of the pattern recognitions
    // then when foinding nthing we can still comback so it continues in a loop and when getting out of the loop its still able to continue with what we had before the intuition
  }

  return generateReport(testedCount, differences);
}

function generateReport(
  testedCount: number,
  differences: Map<string, Observation>,
): Report {
  return { tested: testedCount, differences: differences.values().toArray() };
}
