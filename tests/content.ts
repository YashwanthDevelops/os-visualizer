import { strict as assert } from "node:assert";
import { manifest, lessons } from "../content/os/course";
import { validate } from "../packages/contracts/validate";
validate(manifest);
assert.equal(lessons.length, 76);
assert.equal(Object.keys(manifest.scenes).length, 546);
const broken = structuredClone(manifest);
delete broken.scenes["lesson:II.12:s02"];
assert.throws(() => validate(broken), /lesson:II.12:s02 missing scene/);
console.log(
  "Content relationships, 546 step mappings and missing-scene rejection passed",
);
