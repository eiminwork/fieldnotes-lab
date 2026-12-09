import { compare } from "./compare.ts";
import { boxA, boxB } from "./fixtures.ts";
try {
  console.log(JSON.stringify(compare(boxA, boxB, 10_000), null, 2));
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}
