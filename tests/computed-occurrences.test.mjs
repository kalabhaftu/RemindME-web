import assert from "node:assert/strict";
import { test } from "node:test";
import { format } from "date-fns";
import { generateOccurrences } from "../src/utils/computed-fields.ts";

const task = {
  id: "task-1",
  name: "Evening appointment",
  category: "task",
  recurrence_rules: null,
  task_details: { due_at: "2026-12-18T18:30:00" },
  escalation_state: [],
};

test("calendar and date filters include timed occurrences on the inclusive final day", () => {
  const start = new Date(2026, 11, 10);
  const end = new Date(2026, 11, 18, 23, 59, 59, 999);
  const occurrences = generateOccurrences([task], start, end, start);

  assert.equal(occurrences.length, 1);
  assert.equal(format(occurrences[0].date, "yyyy-MM-dd"), "2026-12-18");
});

test("recurring timed occurrences include the full local end date", () => {
  const recurringTask = {
    ...task,
    recurrence_rules: {
      frequency: "daily",
      interval_count: 1,
      ends: "on_date",
      ends_value: "2026-12-18",
    },
    task_details: { due_at: "2026-12-17T18:30:00" },
  };
  const start = new Date(2026, 11, 17);
  const end = new Date(2026, 11, 18, 23, 59, 59, 999);
  const occurrences = generateOccurrences([recurringTask], start, end, start);

  assert.deepEqual(occurrences.map(({ date }) => format(date, "yyyy-MM-dd")), ["2026-12-17", "2026-12-18"]);
});
