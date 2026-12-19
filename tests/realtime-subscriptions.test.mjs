import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("reminder views share the complete joined-table realtime subscription", () => {
  const people = source("../src/app/people/PeopleClient.tsx");
  const subscriptions = source("../src/app/subscriptions/SubscriptionsClient.tsx");
  const tasks = source("../src/app/tasks/TasksClient.tsx");
  const dashboard = source("../src/app/DashboardClient.tsx");
  assert.match(dashboard, /\.subscribe\(\(status\) => \{[\s\S]*?status === 'SUBSCRIBED'[\s\S]*?router\.refresh\(\)/);
  assert.match(dashboard, /const markDone = async[\s\S]*?showToast\('Marked as done',[\s\S]*?router\.refresh\(\)/);
  const realtime = source("../src/lib/reminder-realtime.ts");
  for (const table of [
    "'reminder_items'",
    "'person_details'",
    "'subscription_details'",
    "'task_details'",
    "'holiday_details'",
    "'recurrence_rules'",
    "'notification_preferences'",
    "'escalation_state'",
  ]) assert.ok(realtime.includes(table), `missing realtime dependency ${table}`);
  assert.match(realtime, /channel\.on\('postgres_changes'/);
  for (const component of [people, subscriptions, tasks, dashboard]) {
    assert.match(component, /listenForReminderDataChanges\(/);
    assert.match(component, /router\.refresh\(\)/);
    assert.match(component, /\.subscribe\(\(status\) => \{[\s\S]*?status === 'SUBSCRIBED'[\s\S]*?router\.refresh\(\)/);
  }
  for (const component of [
    "../src/app/DashboardClient.tsx",
    "../src/app/people/PeopleClient.tsx",
    "../src/app/subscriptions/SubscriptionsClient.tsx",
    "../src/app/tasks/TasksClient.tsx",
  ]) {
    assert.match(source(component), /useRefreshOnReturn\(\(\) => router\.refresh\(\)\)/);
  }
});

test("joined reminder tables used by realtime refresh are in the realtime publication", () => {
  const migration = source("../supabase/migrations/20261210120000_publish_joined_reminder_details.sql");

  assert.match(migration, /alter publication supabase_realtime add table public\.holiday_details/i);
  assert.match(migration, /alter publication supabase_realtime add table public\.notification_preferences/i);
  assert.match(migration, /pg_publication_tables/);
});

test("reminder views refresh when restored from the back-forward cache", () => {
  const hook = source("../src/lib/use-refresh-on-return.ts");
  assert.match(hook, /const onPageShow = \(event: PageTransitionEvent\)/);
  assert.match(hook, /if \(event\.persisted\) refreshIfVisible\(\)/);
  assert.match(hook, /window\.addEventListener\('pageshow', onPageShow\)/);
  assert.match(hook, /window\.removeEventListener\('pageshow', onPageShow\)/);
});
