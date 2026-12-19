import assert from "node:assert/strict";
import { test } from "node:test";
import { formatLocalTime, getLocaleTimeFormat, isCompleteLocalDateTime, joinLocalDateTime, splitLocalDateTime } from "../src/lib/date-time-local.ts";

test("splits local datetime values without applying timezone conversion", () => {
  assert.deepEqual(splitLocalDateTime("2026-12-05T18:45"), { date: "2026-12-05", time: "18:45" });
  assert.deepEqual(splitLocalDateTime("2026-12-05T18:45:00.000Z"), { date: "2026-12-05", time: "18:45" });
  assert.deepEqual(splitLocalDateTime("2026-12-05"), { date: "2026-12-05", time: "" });
  assert.deepEqual(splitLocalDateTime(""), { date: "", time: "" });
});

test("joins only complete, valid local date and time values", () => {
  assert.equal(joinLocalDateTime("2026-12-05", "18:45"), "2026-12-05T18:45");
  assert.equal(joinLocalDateTime("2026-12-05", ""), "2026-12-05T");
  assert.equal(joinLocalDateTime("", "18:45"), "T18:45");
  assert.equal(joinLocalDateTime("2026-12-05", "24:00"), "");
  assert.equal(joinLocalDateTime("2026-99-99", "18:45"), "");
  assert.equal(isCompleteLocalDateTime("2026-12-05T18:45"), true);
  assert.equal(isCompleteLocalDateTime("2026-12-05T"), false);
  assert.equal(isCompleteLocalDateTime("T18:45"), false);
  assert.equal(isCompleteLocalDateTime("2026-02-30T18:45"), false);
});

test("time picker format and displayed wall-clock time follow the app locale", () => {
  assert.equal(getLocaleTimeFormat("en-US"), "12h");
  assert.equal(getLocaleTimeFormat("en-KE"), "24h");
  assert.equal(formatLocalTime("18:05", "en-US"), "6:05 PM");
  assert.equal(formatLocalTime("18:05", "en-KE"), "18:05");
  assert.equal(formatLocalTime("bad", "en-KE"), "Choose time");
});
