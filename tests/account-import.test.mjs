import assert from "node:assert/strict";
import { test } from "node:test";
import { restoreBackupReminders } from "../src/lib/account-import.ts";

function createSupabase({ failedTable = "", cleanupFails = false } = {}) {
  const calls = [];
  const supabase = {
    from(table) {
      const query = { table, operation: "", payload: undefined, filters: [] };
      const chain = {
        select() { query.operation = "select"; return chain; },
        insert(payload) { query.operation = "insert"; query.payload = payload; calls.push(query); return chain; },
        delete() { query.operation = "delete"; calls.push(query); return chain; },
        eq(column, value) { query.filters.push([column, value]); return chain; },
        single() { return Promise.resolve({ data: { id: "created-reminder" }, error: null }); },
        then(resolve, reject) {
          const error = (table === failedTable && query.operation === "insert") || (cleanupFails && query.operation === "delete")
            ? new Error(`simulated ${table} failure`)
            : null;
          const data = query.operation === "select" ? [] : null;
          return Promise.resolve({ data, error }).then(resolve, reject);
        },
      };
      return chain;
    },
  };
  return { supabase, calls };
}

const backupReminder = {
  name: "Alex Birthday",
  category: "person",
  person_details: [{ id: "old-detail-id", reminder_item_id: "old-reminder-id", birthdate: "2000-01-02" }],
  recurrence_rules: [{ id: "old-rule-id", reminder_item_id: "old-reminder-id", frequency: "yearly", interval_count: 1, ends: "never" }],
  notification_preferences: [{ id: "old-pref-id", reminder_item_id: "old-reminder-id", channel: "email", enabled: true }],
};

test("backup import counts a reminder only after every related row succeeds", async () => {
  const { supabase, calls } = createSupabase();
  const result = await restoreBackupReminders(supabase, "current-user", [backupReminder], []);

  assert.deepEqual(result, { imported: 1, skipped: 0, errors: [] });
  assert.deepEqual(calls.map(({ table }) => table), [
    "reminder_items",
    "person_details",
    "recurrence_rules",
    "notification_preferences",
  ]);
  assert.equal(calls[1].payload.reminder_item_id, "created-reminder");
  assert.equal("id" in calls[1].payload, false);
  assert.equal(calls[2].payload.reminder_item_id, "created-reminder");
  assert.equal("id" in calls[2].payload, false);
  assert.equal(calls[3].payload[0].reminder_item_id, "created-reminder");
  assert.equal("id" in calls[3].payload[0], false);
});

for (const failedTable of ["person_details", "recurrence_rules", "notification_preferences"]) {
  test(`backup import rolls back the new reminder when ${failedTable} fails`, async () => {
    const { supabase, calls } = createSupabase({ failedTable });
    const result = await restoreBackupReminders(supabase, "current-user", [backupReminder], []);

    assert.equal(result.imported, 0);
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0], /Failed to fully import Alex Birthday/);
    const cleanup = calls.find(({ table, operation }) => table === "reminder_items" && operation === "delete");
    assert.deepEqual(cleanup.filters, [["id", "created-reminder"], ["user_id", "current-user"]]);
  });
}

test("backup import reports when scoped rollback also fails", async () => {
  const { supabase } = createSupabase({ failedTable: "person_details", cleanupFails: true });
  const result = await restoreBackupReminders(supabase, "current-user", [backupReminder], []);

  assert.equal(result.imported, 0);
  assert.match(result.errors[0], /cleanup failed and a partial reminder may remain/);
});

test("backup import skips existing reminders without writing them again", async () => {
  const { supabase, calls } = createSupabase();
  const result = await restoreBackupReminders(supabase, "current-user", [backupReminder], [
    { name: "Alex Birthday", category: "person" },
  ]);

  assert.deepEqual(result, { imported: 0, skipped: 1, errors: [] });
  assert.deepEqual(calls, []);
});
