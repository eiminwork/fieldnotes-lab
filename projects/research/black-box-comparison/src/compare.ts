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

    // Input validation
    if (!Number.isInteger(input[0]) || !Number.isInteger(input[1]))
      throw new Error("The inputs must be integers");

    // Input range validation
    if (
      input[0] < LOWERBOUND ||
      input[0] > UPPERBOUND ||
      input[1] < LOWERBOUND ||
      input[1] > UPPERBOUND
    )
      throw new Error("The inputs must be between -1000000 and 1000000");

    // Check if there is already a record of the input combination
    if (checkDuplication(input)) return;

    // We run the test
    const outputA = _a(input[0], input[1]);
    const outputB = _b(input[0], input[1]);
    testedCount++;

    // The key is a combination of both inputs
    records.set(createKey(input[0], input[1]), {
      input: input,
      a: outputA,
      b: outputB,
    });

    // TODO: Record actual differences separately
  }

  // Mandatory search: test the extreme input combinations first.
  // Check whether the initial observations already reveal differences.

  // Here is where the main exploration loop starts
  while (allowTest()) {
    // Global exploration:
    // Take the center and continue subdividing the remaining ranges.

    // Check for interesting behavior after each test.
    // If something is found, temporarily suspend the other searches.

    // Local investigation:
    // Explore up to 10 increments in each direction for both inputs.
    // Swap the input positions and compare the resulting behavior.

    // Boundary discovery:
    // Investigate where the observed behavior starts and stops.

    // Pattern recognition:
    // Check if behavior continues beyond an apparent boundary.
    // Equalities between inequalities may also reveal a pattern.

    // Once the local investigation is exhausted, resume the
    // previous exploration without losing its state.

    // TODO: Stop when no unexplored candidates remain.
  }

  // Analyze recurring behavior, exceptions and potential patterns.
  // Keep observed frequencies separate from conclusions about
  // the complete input space.

  return generateReport(testedCount, differences);
}

function generateReport(
  testedCount: number,
  differences: Map<string, Observation>,
): Report {
  return {
    tested: testedCount,
    differences: differences.values().toArray(),
  };
}
