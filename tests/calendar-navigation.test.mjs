import assert from "node:assert/strict";
import { test } from "node:test";
import { getCalendarNavigationDate, getCalendarPeriodNavigationDate } from "../src/lib/design/calendar-navigation.ts";

const date = (value) => new Date(`${value}T12:00:00Z`);
const asDay = (value) => value?.toISOString().slice(0, 10);

test("calendar arrows move by day or by week", () => {
  const current = date("2026-12-03");
  assert.equal(asDay(getCalendarNavigationDate(current, "ArrowLeft")), "2026-12-02");
  assert.equal(asDay(getCalendarNavigationDate(current, "ArrowRight")), "2026-12-04");
  assert.equal(asDay(getCalendarNavigationDate(current, "ArrowUp")), "2026-11-26");
  assert.equal(asDay(getCalendarNavigationDate(current, "ArrowDown")), "2026-12-10");
});

test("Home and End move focus to the calendar week boundaries", () => {
  const current = date("2026-12-03");
  assert.equal(asDay(getCalendarNavigationDate(current, "Home")), "2026-11-29");
  assert.equal(asDay(getCalendarNavigationDate(current, "End")), "2026-12-05");
});

test("PageUp and PageDown move by month, or by year with Shift", () => {
  const current = date("2026-12-31");
  assert.equal(asDay(getCalendarNavigationDate(current, "PageUp")), "2026-11-30");
  assert.equal(asDay(getCalendarNavigationDate(current, "PageDown")), "2027-01-31");
  assert.equal(asDay(getCalendarNavigationDate(current, "PageUp", true)), "2025-12-31");
  assert.equal(asDay(getCalendarNavigationDate(current, "PageDown", true)), "2027-12-31");
});

test("calendar month navigation never skips a month when current day is the 29th through 31st", () => {
  assert.equal(asDay(getCalendarPeriodNavigationDate(date("2026-01-31"), 1, "month")), "2026-02-01");
  assert.equal(asDay(getCalendarPeriodNavigationDate(date("2026-03-31"), -1, "month")), "2026-02-01");
});

test("unhandled keys do not change the focused date", () => {
  assert.equal(getCalendarNavigationDate(date("2026-12-03"), "Enter"), null);
});
