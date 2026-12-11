import type { BlackBox, Input, Observation, Report } from "./types.ts";

export function compare(_a: BlackBox, _b: BlackBox, _budget: number): Report {
  let testedCount = 0;
  const differences: Map<number, Observation> = new Map();
  const LOWERBOUND = -1000000;
  const UPPERBOUND = 1000000;

  function allowTest(): boolean {
    return testedCount < _budget ? true : false;
  }

  function checkDuplication(input: Input): boolean {
    const found = differences
      .values()
      .find((o) => o.input[0] === input[0] && o.input[1] === input[1]);

    if (found === undefined) return false;

    return true;
  }

  function testInput(input: Input) {
    //Input validation
    if (typeof input[0] !== "number" || typeof input[1] !== "number")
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

    //for now we just add every unique record
    differences.set(testedCount, { input: input, a: outputA, b: outputB });
  }

  // // Here is where the main loop starts
  // while (allowTest()) {
  //   //we start with the edges

  //   //then we take the center

  //   // we continue taking centers
  // }

  //here we test if code works
  testInput([1, 2] as Input);

  return generateReport(testedCount, differences);
}

function generateReport(
  testedCount: number,
  differences: Map<number, Observation>,
): Report {
  return { tested: testedCount, differences: differences.values().toArray() };
}
