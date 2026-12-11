import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyNotificationPrefsOverrides,
  applyTemplateNotificationDefaults,
  captureNotificationPrefsEdits,
  DEFAULT_NOTIFICATION_PREFS,
  mergeGlobalNotificationDefaults,
  parseNotificationPrefs,
} from '../src/lib/notification-preferences.ts';

test('account notification defaults override stale local values and preserve channel offsets', () => {
  const local = parseNotificationPrefs({
    ...DEFAULT_NOTIFICATION_PREFS,
    email: { ...DEFAULT_NOTIFICATION_PREFS.email, enabled: true, offset_days: 7 },
  });
  assert.ok(local);

  const merged = mergeGlobalNotificationDefaults(local, {
    default_channels: { email: false, push: false },
    default_lead_time: 'evening_of',
    default_custom_time: '18:30',
  });

  assert.equal(merged.email.enabled, false);
  assert.equal(merged.push.enabled, false);
  assert.equal(merged.email.lead_time, 'evening_of');
  assert.equal(merged.email.custom_time, '18:30');
  assert.equal(merged.email.offset_days, 7);
});

test('per-reminder edits survive delayed defaults without freezing untouched fields', () => {
  const initial = parseNotificationPrefs(DEFAULT_NOTIFICATION_PREFS);
  assert.ok(initial);
  const visible = applyNotificationPrefsOverrides(initial, { email: { enabled: false } });
  const edited = parseNotificationPrefs({
    ...visible,
    email: { ...visible.email, lead_time: 'custom' },
  });
  assert.ok(edited);

  const overrides = captureNotificationPrefsEdits(initial, visible, edited, { email: { enabled: false } });
  const delayed = mergeGlobalNotificationDefaults(initial, {
    default_channels: { email: true, push: false },
    default_lead_time: 'evening_of',
    default_custom_time: '19:00',
  });
  const final = applyNotificationPrefsOverrides(delayed, overrides);

  assert.equal(final.email.enabled, false);
  assert.equal(final.email.lead_time, 'custom');
  assert.equal(final.email.custom_time, '19:00');
  assert.equal(final.push.enabled, false);
  assert.equal(final.push.lead_time, 'evening_of');
});

test('invalid saved preference fields fall back to safe values', () => {
  const parsed = parseNotificationPrefs({
    email: { enabled: 'yes', lead_time: 'not-a-time', custom_time: '29:99', offset_days: -2 },
  });

  assert.ok(parsed);
  assert.equal(parsed.email.enabled, DEFAULT_NOTIFICATION_PREFS.email.enabled);
  assert.equal(parsed.email.lead_time, DEFAULT_NOTIFICATION_PREFS.email.lead_time);
  assert.equal(parsed.email.custom_time, DEFAULT_NOTIFICATION_PREFS.email.custom_time);
  assert.equal(parsed.email.offset_days, DEFAULT_NOTIFICATION_PREFS.email.offset_days);
  assert.deepEqual(parsed.push, DEFAULT_NOTIFICATION_PREFS.push);
});

test('template defaults override channels and lead time without inheriting account offsets', () => {
  const result = applyTemplateNotificationDefaults(DEFAULT_NOTIFICATION_PREFS, ['email', 'push'], 'evening_of');

  assert.equal(result.email.enabled, true);
  assert.equal(result.push.enabled, true);
  assert.equal(result.telegram.enabled, false);
  assert.equal(result.in_app.enabled, false);
  assert.equal(result.email.lead_time, 'evening_of');
  assert.equal(result.email.offset_days, 0);
  assert.equal(result.email.custom_time, DEFAULT_NOTIFICATION_PREFS.email.custom_time);
});

test('invalid template defaults preserve inherited settings', () => {
  const result = applyTemplateNotificationDefaults(DEFAULT_NOTIFICATION_PREFS, ['email', 'unknown'], 'bad');

  assert.equal(result.email.enabled, true);
  assert.equal(result.push.enabled, false);
  assert.equal(result.email.lead_time, DEFAULT_NOTIFICATION_PREFS.email.lead_time);
});
