import test from "node:test";
import assert from "node:assert/strict";
import { valid } from "./assemble.ts";
test("reject unsafe identifiers and out-of-range counts", () => {
  assert.ok(valid("tenant-1", "job_1", "75"));
  for (const id of ["", "..", "a/b", "a:b", "x".repeat(65)]) {
    assert.ok(!valid(id, "b", "2"));
    assert.ok(!valid("a", id, "2"));
  }
  for (const count of ["-1", "0", "01", "76", "1.1"])
    assert.ok(!valid("a", "b", count));
});
