export type Input = readonly [number, number];
export type BlackBox = (a: number, b: number) => number;
export type Observation = { input: Input; a: number; b: number };
export type Report = { tested: number; differences: Observation[] };
