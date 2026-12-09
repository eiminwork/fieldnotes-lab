import type { BlackBox } from "./types.ts";
// Synthetic fixtures only. Treat these functions as opaque when designing tests.
export const boxA: BlackBox = (a, b) => a + b;
export const boxB: BlackBox = (a, b) => a + b + (a >= 4732 && a < 8000 ? 1 : 0);
export const identical: BlackBox = (a, b) => a + b;
