import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";
import { CheckCircle2, Circle, Search } from "../src/components/ui/MaterialIcons.tsx";
import { Modal } from "../src/components/ui/Modal.tsx";
import { M3TextField } from "../src/components/ui/M3TextField.tsx";
import { M3AvatarPicker } from "../src/components/ui/M3AvatarPicker.tsx";
import { shouldShowBottomNavigation } from "../src/lib/navigation.ts";
import { M3BackLink } from "../src/components/ui/M3BackLink.tsx";
import { M3ButtonLink, M3IconButtonLink } from "../src/components/ui/M3ButtonLink.tsx";
import { RouteLoadError } from "../src/components/ui/RouteLoadError.tsx";
import { M3Snackbar } from "../src/components/ui/M3Snackbar.tsx";
import { M3Toolbar } from "../src/components/ui/Toolbar.tsx";
import { M3Tabs } from "../src/components/ui/Tabs.tsx";
import { M3ListItemButton, M3SelectableCardButton } from "../src/components/ui/List.tsx";
import { M3MasterDetail } from "../src/components/ui/M3MasterDetail.tsx";
import { M3IconChoiceGroup } from "../src/components/ui/M3IconChoiceGroup.tsx";
import { CustomCheckbox } from "../src/components/forms/CustomCheckbox.tsx";
import { mergeDateFieldDescriptionIds, resolveDateFieldDescriptionText } from "../src/lib/date-field-description.ts";
import { validatePersonForm } from "../src/lib/people-form-validation.ts";
import { getAuthenticatedLoginRedirectUrl, getLoginRedirectUrl, getSafeInternalRedirectPath } from "../src/lib/auth-redirect.ts";
import { GENDER_LABELS, RELATIONSHIP_LABELS, ZODIAC_META } from "../src/lib/constants.ts";

const splitButtonCss = readFileSync(new URL("../src/components/ui/SplitButton.module.css", import.meta.url), "utf8");
const splitButtonSource = readFileSync(new URL("../src/components/ui/SplitButton.tsx", import.meta.url), "utf8");
const appearanceCss = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const buttonSource = readFileSync(new URL("../src/components/ui/Button.tsx", import.meta.url), "utf8");
const tabsSource = readFileSync(new URL("../src/components/ui/Tabs.tsx", import.meta.url), "utf8");
const calendarCss = appearanceCss;
const fabMenuSource = readFileSync(new URL("../src/components/ui/M3FabMenu.tsx", import.meta.url), "utf8");
const fabMenuCss = readFileSync(new URL("../src/components/ui/M3FabMenu.module.css", import.meta.url), "utf8");
const appShellSource = readFileSync(new URL("../src/components/AppShell.tsx", import.meta.url), "utf8");
const navigationSource = readFileSync(new URL("../src/lib/navigation.ts", import.meta.url), "utf8");
const routeFocusSource = readFileSync(new URL("../src/components/RouteFocusManager.tsx", import.meta.url), "utf8");
const appErrorSource = readFileSync(new URL("../src/app/error.tsx", import.meta.url), "utf8");
const notificationPrefsSource = readFileSync(new URL("../src/components/forms/NotificationPrefs.tsx", import.meta.url), "utf8");
const notificationsClientSource = readFileSync(new URL("../src/app/notifications/NotificationsClient.tsx", import.meta.url), "utf8");
const mobileAppHintSource = readFileSync(new URL("../src/components/MobileAppHint.tsx", import.meta.url), "utf8");
const loginSource = readFileSync(new URL("../src/app/login/page.tsx", import.meta.url), "utf8");
const authMiddlewareSource = readFileSync(new URL("../src/utils/supabase/middleware.ts", import.meta.url), "utf8");
const searchSource = readFileSync(new URL("../src/app/search/page.tsx", import.meta.url), "utf8");
const taskNewSource = readFileSync(new URL("../src/app/tasks/new/page.tsx", import.meta.url), "utf8");
const taskEditSource = readFileSync(new URL("../src/app/tasks/[id]/edit/page.tsx", import.meta.url), "utf8");
const personEditSource = readFileSync(new URL("../src/app/people/[id]/edit/page.tsx", import.meta.url), "utf8");
const subscriptionEditSource = readFileSync(new URL("../src/app/subscriptions/[id]/edit/page.tsx", import.meta.url), "utf8");
const reminderActionsSource = readFileSync(new URL("../src/app/actions/reminders.ts", import.meta.url), "utf8");
const settingsSource = readFileSync(new URL("../src/app/settings/page.tsx", import.meta.url), "utf8");
const disclosureSource = readFileSync(new URL("../src/components/ui/M3Disclosure.tsx", import.meta.url), "utf8");
const templatesSource = readFileSync(new URL("../src/app/templates/page.tsx", import.meta.url), "utf8");
const notificationsSource = readFileSync(new URL("../src/app/notifications/NotificationsClient.tsx", import.meta.url), "utf8");
const masterDetailSource = readFileSync(new URL("../src/components/ui/M3MasterDetail.tsx", import.meta.url), "utf8");
const newHolidaySource = readFileSync(new URL("../src/app/holidays/new/page.tsx", import.meta.url), "utf8");
const personCreateSource = readFileSync(new URL("../src/app/people/new/page.tsx", import.meta.url), "utf8");
const subscriptionCreateSource = readFileSync(new URL("../src/app/subscriptions/new/page.tsx", import.meta.url), "utf8");
const taskCreateSource = readFileSync(new URL("../src/app/tasks/new/page.tsx", import.meta.url), "utf8");
const appBarSource = readFileSync(new URL("../src/components/ui/M3AppBar.tsx", import.meta.url), "utf8");
const firebaseClientSource = readFileSync(new URL("../src/lib/firebase-client.ts", import.meta.url), "utf8");
const holidaysSource = readFileSync(new URL("../src/app/holidays/page.tsx", import.meta.url), "utf8");
const dateTimeRoutePaths = [
  "../src/app/tasks/new/page.tsx",
  "../src/app/tasks/[id]/edit/page.tsx",
  "../src/app/people/new/page.tsx",
  "../src/app/people/[id]/edit/page.tsx",
];
const dateTimeRouteSources = dateTimeRoutePaths.map((path) => readFileSync(new URL(path, import.meta.url), "utf8"));

test("people metadata uses semantic symbols and leaves color to the theme", () => {
  assert.ok(Object.values(RELATIONSHIP_LABELS).every(({ icon }) => typeof icon === "string" && icon.length > 0));
  assert.ok(Object.values(RELATIONSHIP_LABELS).every((value) => !("emoji" in value)));
  assert.ok(Object.values(GENDER_LABELS).every((value) => !("color" in value)));
  assert.ok(Object.values(ZODIAC_META).every((value) => !("color" in value)));
});

test("custom appearance seed keeps the visible label in the input name", () => {
  const page = readFileSync(new URL("../src/app/settings/appearance/page.tsx", import.meta.url), "utf8");
  const colorPickerRow = page.match(/<label className="m3-color-picker-row" htmlFor="custom-seed-color">([\s\S]*?)<\/label>/)?.[1] ?? "";
  const customColorInput = colorPickerRow.match(/<input[\s\S]*?\/>/)?.[0] ?? "";

  assert.match(page, /<label className="m3-color-picker-row" htmlFor="custom-seed-color">/);
  assert.match(customColorInput, /type="color"/);
  assert.doesNotMatch(customColorInput, /aria-label=/);
});

test("calendar setup disclosures use native expandable summaries with shared M3 styling", () => {
  assert.match(settingsSource, /<M3Disclosure summary="Google Calendar setup">/);
  assert.match(settingsSource, /<M3Disclosure summary="Outlook Calendar setup">/);
  assert.match(disclosureSource, /<details \{\.\.\.props\} ref=\{elementRef\} className=\{cn\('m3-disclosure', className\)\}>/);
  assert.match(disclosureSource, /variable: '--m3-disclosure-chevron-rotation'/);
  assert.match(disclosureSource, /<summary className="m3-disclosure-trigger m3-interactive-card m3-type-label-large-emphasized">/);
  assert.match(disclosureSource, /<ChevronDown className="m3-disclosure-chevron" size=\{20\} aria-hidden="true" \/>/);
  assert.match(appearanceCss, /\.m3-disclosure-trigger\s*\{[^}]*min-height:\s*3\.5rem/s);
  assert.match(appearanceCss, /\.m3-disclosure-chevron\s*\{[^}]*transform:\s*rotate\(var\(--m3-disclosure-chevron-rotation, 0deg\)\)/);
});

test("custom checkboxes use Material geometry and separate disabled state colors", () => {
  const markup = renderToStaticMarkup(createElement(CustomCheckbox, {
    checked: true,
    disabled: true,
    label: "Email",
    onChange() {},
  }));

  assert.match(markup, /<input[^>]*type="checkbox"[^>]*disabled=""/);
  assert.match(markup, /class="m3-checkbox-indicator"/);
  assert.match(markup, /class="m3-checkbox-label m3-type-body-medium select-none"/);
  assert.doesNotMatch(markup, /opacity-50/);
  assert.match(appearanceCss, /\.m3-checkbox-input:disabled \+ \.m3-checkbox-indicator[\s\S]*?--m3-opacity-disabled-content/);
  assert.match(appearanceCss, /\.m3-checkbox:has\(\.m3-checkbox-input:disabled\) \.m3-checkbox-label[\s\S]*?--m3-opacity-disabled-content/);
  assert.match(appearanceCss, /--m3-checkbox-container-size:\s*1\.125rem/);
  assert.match(appearanceCss, /border-radius:\s*var\(--m3-checkbox-container-shape\)/);
  assert.match(appearanceCss, /@media \(forced-colors: active\)[\s\S]*?\.m3-checkbox-input:checked \+ \.m3-checkbox-indicator[\s\S]*?background-color: Highlight/);
  assert.match(appearanceCss, /\.m3-checkbox-input:disabled:checked \+ \.m3-checkbox-indicator[\s\S]*?background-color: GrayText/);
});

test("settings default channels use the shared M3 checkbox control", () => {
  const settingsSource = readFileSync(new URL("../src/app/settings/page.tsx", import.meta.url), "utf8");
  const defaultChannelSection = settingsSource.match(/<legend className="m3-type-label-large-emphasized text-on-surface">Default channels<\/legend>([\s\S]*?)<\/fieldset>/)?.[1] ?? "";

  assert.match(settingsSource, /import \{ CustomCheckbox \} from '@\/components\/forms\/CustomCheckbox'/);
  assert.equal((defaultChannelSection.match(/<CustomCheckbox/g) ?? []).length, 1);
  assert.match(defaultChannelSection, /defaultChannels\[ch\] \|\| false/);
  assert.match(defaultChannelSection, /setDefaultChannels\(\{ \.\.\.defaultChannels, \[ch\]: checked \}\)/);
  assert.doesNotMatch(defaultChannelSection, /<input[\s\S]*?type="checkbox"/);
});

test("in-app notifications use shared M3 list items and keep the read action labeled", () => {
  assert.match(notificationsClientSource, /<M3List variant="segmented" aria-label="In-app notifications">/);
  assert.match(notificationsClientSource, /const rowProps = \{[\s\S]*?headline:[\s\S]*?supportingText:/);
  assert.match(notificationsClientSource, /if \(!notification\.read_at\)\s*\{[\s\S]*?<M3ListItemButton/);
  assert.match(notificationsClientSource, /<M3ListItemButton[\s\S]*?disabled=\{busyId === notification\.id\}[\s\S]*?onClick=\{\(\) => markAsRead\(notification\.id\)\}[\s\S]*?aria-label=\{`Mark \$\{notification\.title\} as read`\}/);
  assert.match(notificationsClientSource, /trailing=\{<Check size=\{19\} aria-hidden="true" \/>\}/);
  assert.match(notificationsClientSource, /return <M3ListItem key=\{notification\.id\} \{\.\.\.rowProps\}>\{null\}<\/M3ListItem>/);
  assert.doesNotMatch(notificationsClientSource, /<M3ListItemButton[\s\S]*?<M3IconButton/);
});

test("open modal instances have unique, correctly linked accessible names", () => {
  const markup = renderToStaticMarkup(
    createElement(
      Fragment,
      null,
      createElement(Modal, { key: "first", isOpen: true, onClose() {}, title: "First dialog" }, "First content"),
      createElement(Modal, { key: "second", isOpen: true, onClose() {}, title: "Second dialog" }, "Second content"),
    ),
  );

  const dialogNames = Array.from(markup.matchAll(/<dialog[^>]*aria-labelledby="([^"]+)"/g), ([, id]) => id);
  const headingIds = Array.from(markup.matchAll(/<h2[^>]*id="([^"]+)"/g), ([, id]) => id);

  assert.equal(dialogNames.length, 2);
  assert.equal(headingIds.length, 2);
  assert.equal(new Set(headingIds).size, 2);
  assert.deepEqual(dialogNames, headingIds);
});

test("shared dialogs cap basic width and support a compact full-screen variant", () => {
  const modalSource = readFileSync(new URL("../src/components/ui/Modal.tsx", import.meta.url), "utf8");

  assert.match(modalSource, /variant\?: 'basic' \| 'fullscreen' \| 'responsive'/);
  assert.match(appearanceCss, /width: min\(calc\(100vw - 2rem\), 35rem\)/);
  assert.match(appearanceCss, /@media \(max-width: 599px\)[\s\S]*?\.m3-dialog-responsive/);
});

test("menu select uses the Expressive Material surface and preserves a named controlled value", () => {
  const menuSelectSource = readFileSync(new URL("../src/components/ui/M3MenuSelectField.tsx", import.meta.url), "utf8");
  assert.match(menuSelectSource, /from 'material\/react'/);
  assert.match(menuSelectSource, /<Select[\s\S]*?label=\{label\}[\s\S]*?value=\{value\}[\s\S]*?popupSurface="expressive"/);
  for (const prop of ["name", "required", "supportingText", "error"]) {
    assert.match(menuSelectSource, new RegExp(`${prop}\\?:`), `shared select should support ${prop}`);
    assert.match(menuSelectSource, new RegExp(`${prop}=\\{${prop}\\}`), `shared select should forward ${prop}`);
  }
  assert.match(menuSelectSource, /onChange=\{\(event\) => onValueChange\(event\.detail\.value \?\? ''\)\}/);
  assert.match(menuSelectSource, /<SelectOption key=\{option\.value\} value=\{option\.value\} disabled=\{option\.disabled\}>/);
  assert.match(appearanceCss, /\.m3-menu-select-field\s*\{\s*display:\s*block;\s*width:\s*100%;\s*min-width:\s*0;/);

  const selectCallsitePaths = [
    "../src/app/templates/page.tsx",
    "../src/app/people/new/page.tsx",
    "../src/app/people/[id]/edit/page.tsx",
    "../src/app/not-found.tsx",
    "../src/app/error.tsx",
    "../src/app/tasks/new/page.tsx",
    "../src/app/tasks/[id]/edit/page.tsx",
    "../src/app/subscriptions/new/page.tsx",
    "../src/app/subscriptions/[id]/edit/page.tsx",
    "../src/app/settings/page.tsx",
    "../src/app/holidays/page.tsx",
    "../src/components/people/PeopleTable.tsx",
    "../src/components/forms/CustomSelect.tsx",
  ];
  let controlCount = 0;
  for (const path of selectCallsitePaths) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.doesNotMatch(source, /M3SelectField|<select\b/);
    for (const match of source.matchAll(/<M3MenuSelectField\b([\s\S]*?)\/>/g)) {
      controlCount += 1;
      assert.match(match[1], /\blabel=/, `${path} select should have a visible accessible label`);
      assert.match(match[1], /\bvalue=/, `${path} select should receive its current controlled value`);
      assert.match(match[1], /\bonValueChange=/, `${path} select should be connected to its state update`);
      assert.match(match[1], /\boptions=/, `${path} select should use the shared option model`);
    }
  }
  assert.ok(controlCount >= 15, `expected to cover all app select controls, found ${controlCount}`);
});

test("shared text inputs and textareas use the M3 body-large type role", () => {
  const inputMarkup = renderToStaticMarkup(createElement(M3TextField, {
    id: "field-name",
    label: "Name",
    value: "Example",
    onChange() {},
  }));
  const textareaMarkup = renderToStaticMarkup(createElement(M3TextField, {
    as: "textarea",
    id: "field-notes",
    label: "Notes",
    value: "Example note",
    onChange() {},
  }));

  assert.match(inputMarkup, /<input[^>]*class="[^"]*m3-type-body-large/);
  assert.match(textareaMarkup, /<textarea[^>]*class="[^"]*m3-type-body-large/);
  assert.match(inputMarkup, /m3-text-field-control-wrap[\s\S]*<label[^>]*class="[^"]*m3-text-field-label/);
  assert.match(textareaMarkup, /m3-text-field-control-wrap[\s\S]*<label[^>]*class="[^"]*m3-text-field-label/);
  assert.match(inputMarkup, /placeholder=" "/);
  assert.match(appearanceCss, /\.m3-text-field-control-wrap:has\(\.m3-text-field-control:focus\) \.m3-text-field-label/);
  assert.match(appearanceCss, /\.m3-text-field-control-wrap:has\(\.m3-text-field-control:not\(:placeholder-shown\)\) \.m3-text-field-label/);
  assert.match(appearanceCss, /\.m3-text-field-control-wrap:has\(\.m3-text-field-control:focus\) \.m3-text-field-label\s*\{\s*color:\s*var\(--m3-primary\)/);
  assert.match(appearanceCss, /\.m3-text-field:has\(\.m3-field\[aria-invalid="true"\]\) \.m3-text-field-label[\s\S]*?color:\s*var\(--m3-error\)/);
  assert.match(appearanceCss, /\.m3-field\s*\{[^}]*border-radius:\s*var\(--m3-shape-corner-extra-small\)/);
  for (const path of ["../src/app/login/page.tsx", "../src/app/templates/page.tsx", "../src/app/settings/page.tsx"]) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.doesNotMatch(source, /controlClassName="(?:font-mono )?text-sm/);
  }
});

test("desktop navigation remains scrollable on short viewports and OS reduced motion always wins", () => {
  const navRailRules = Array.from(appearanceCss.matchAll(/\.m3-nav-rail\s*\{([^}]*)\}/g), ([, rule]) => rule);
  const desktopNavRailRule = navRailRules.find((rule) => /height:\s*100dvh/.test(rule)) ?? "";
  const reducedMotionRule = appearanceCss.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after\s*\{([^}]*)\}/)?.[1] ?? "";

  assert.match(desktopNavRailRule, /min-height:\s*0/);
  assert.match(desktopNavRailRule, /overflow-y:\s*auto/);
  assert.match(desktopNavRailRule, /overscroll-behavior:\s*contain/);
  assert.match(reducedMotionRule, /animation-duration:\s*0\.01ms\s*!important/);
  assert.doesNotMatch(reducedMotionRule, /data-motion/);
  const appearancePage = readFileSync(new URL("../src/app/settings/appearance/page.tsx", import.meta.url), "utf8");
  assert.match(appearancePage, /device’s Reduce Motion setting is always respected/);
});

test("snackbars expose dismiss controls and keep errors persistent while temporary feedback pauses", () => {
  const markup = renderToStaticMarkup(createElement(M3Snackbar, {
    message: "Could not save reminder",
    tone: "error",
    onDismiss: () => {},
  }));
  const snackbarSource = readFileSync(new URL("../src/components/ui/M3Snackbar.tsx", import.meta.url), "utf8");

  assert.match(markup, /role="alert"/);
  assert.match(markup, /role="status"/);
  assert.match(markup, /data-visible="true"/);
  assert.match(markup, /aria-label="Dismiss message"/);
  assert.match(snackbarSource, /persistent = tone === 'error'/);
  assert.match(snackbarSource, /clearTimeout\(timeout\)/);
  assert.match(snackbarSource, /onMouseEnter=\{\(\) => setPaused\(true\)\}/);
  assert.match(snackbarSource, /onDismissRef = useRef\(onDismiss\)/);
  assert.match(snackbarSource, /remainingMsRef\.current = Math\.max\(0, deadline - performance\.now\(\)\)/);

  const settingsPage = readFileSync(new URL("../src/app/settings/page.tsx", import.meta.url), "utf8");
  assert.match(settingsPage, /<M3Snackbar[\s\S]*?durationMs=\{3000\}/);
  assert.doesNotMatch(settingsPage, /setTimeout\(\(\) => setToast\(null\), 3000\)/);

  const emptySnackbar = renderToStaticMarkup(createElement(M3Snackbar, { message: "", onDismiss: () => {} }));
  assert.match(emptySnackbar, /role="status"/);
  assert.match(emptySnackbar, /role="alert"/);
  assert.match(emptySnackbar, /data-visible="false"/);
});

test("M3 text fields link labels, supporting text, and inline errors to the native control", () => {
  const markup = renderToStaticMarkup(createElement(M3TextField, {
    id: "service-name",
    label: "Service name",
    value: "",
    required: true,
    error: "Enter a service name.",
    supportingText: "Use the name shown on your statement.",
    onChange() {},
  }));

  assert.match(markup, /<div class="m3-text-field-control-wrap">[\s\S]*?<label for="service-name" class="[^"]*m3-text-field-label/);
  assert.match(markup, /id="service-name"[^>]*required=""[^>]*aria-invalid="true"/);
  assert.match(markup, /aria-describedby="service-name-error-text"/);
  assert.match(markup, /id="service-name-error-text"[^>]*role="alert"[^>]*>Enter a service name\.<\/p>/);

  const supportingMarkup = renderToStaticMarkup(createElement(M3TextField, {
    id: "service-notes",
    label: "Notes",
    supportingText: "Optional details",
    value: "",
    onChange() {},
  }));
  assert.match(supportingMarkup, /aria-describedby="service-notes-supporting-text"/);
  assert.match(supportingMarkup, /id="service-notes-supporting-text"[^>]*>Optional details<\/p>/);
});

test("auth, search, settings, templates, and reminder forms use the shared M3 text field", () => {
  const routePaths = [
    "../src/app/login/page.tsx",
    "../src/app/search/page.tsx",
    "../src/app/tasks/new/page.tsx",
    "../src/app/tasks/[id]/edit/page.tsx",
    "../src/app/people/new/page.tsx",
    "../src/app/people/[id]/edit/page.tsx",
    "../src/app/subscriptions/new/page.tsx",
    "../src/app/subscriptions/[id]/edit/page.tsx",
    "../src/app/holidays/new/page.tsx",
    "../src/app/templates/page.tsx",
    "../src/app/settings/page.tsx",
  ];
  const routeSources = routePaths.map((path) => readFileSync(new URL(path, import.meta.url), "utf8"));

  assert.ok(routeSources.every((source) => source.includes("M3TextField")));
});

test("login password field does not repeat its visible label in placeholder copy", () => {
  const passwordField = loginSource.match(/<M3TextField\s+id="password"[\s\S]*?\/>/)?.[0] ?? "";
  assert.match(passwordField, /label="Password"/);
  assert.doesNotMatch(passwordField, /placeholder=/);
  assert.match(loginSource, /<M3IconButton[\s\S]*?size="xs"[\s\S]*?aria-label=\{showPassword \? 'Hide password' : 'Show password'\}/);
  assert.doesNotMatch(loginSource, /className="m3-icon-button size-10"/);
});

test("informational login status uses the decorative outline role", () => {
  assert.match(loginSource, /className="[^"]*border-outline-variant bg-secondary-container[^"]*" role="status"/);
});

test("settled typeahead search announces result counts without nesting error controls in alerts", () => {
  assert.match(searchSource, /const searchStatus = !loading && query\.trim\(\) && !error/);
  assert.match(searchSource, /role="status" aria-live="polite" aria-atomic="true">\s*\{searchStatus\}/);
  assert.match(searchSource, /<p role="alert">\{error\}<\/p>/);
  assert.doesNotMatch(searchSource, /className="grid gap-2" aria-live="polite"/);
});

test("notification empty states use a Material expressive shape and templates stay icon-free", () => {
  const emptyStateSource = readFileSync(new URL("../src/components/EmptyState.tsx", import.meta.url), "utf8");
  assert.match(emptyStateSource, /kind === 'templates' \? null : CalendarClock/);
  assert.match(emptyStateSource, /<ExpressiveShape name="softBurst" className="m3-empty-state-icon">/);
  assert.match(emptyStateSource, /<Icon size=\{30\} strokeWidth=\{1\.7\} \/>/);
  assert.match(appearanceCss, /\.m3-empty-state-icon\.m3-expressive-shape\s*\{[^}]*border-radius:\s*0/s);
});

test("dashboard stat cards center their content and keep long labels inside equal-width cards", () => {
  assert.match(appearanceCss, /\.m3-stat-card\s*\{[^}]*align-content:\s*center;[^}]*justify-items:\s*center;[^}]*text-align:\s*center;/s);
  assert.match(appearanceCss, /\.m3-stat-copy\s*\{[^}]*justify-items:\s*center;/s);
  assert.match(appearanceCss, /@media\s*\(max-width:\s*420px\)\s*\{[\s\S]*?\.m3-stat-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(appearanceCss, /\.m3-stat-card:last-child\s*\{\s*grid-column:\s*1\s*\/\s*-1;\s*justify-self:\s*center;/);
});

test("custom holiday edit uses the shared M3 fields and existing update contract", () => {
  const editRoute = readFileSync(new URL("../src/app/holidays/[id]/edit/page.tsx", import.meta.url), "utf8");
  const editLinks = readFileSync(new URL("../src/lib/edit-links.ts", import.meta.url), "utf8");

  assert.match(editRoute, /category !== 'custom_holiday'/);
  assert.match(editRoute, /<M3TextField[^>]*label="Event name"/);
  assert.match(editRoute, /<M3DateField[^>]*label="Date"/);
  assert.match(editRoute, /<NotificationPrefsForm/);
  assert.match(editRoute, /updateReminder\(item\.id,[\s\S]*holiday_details:[\s\S]*recurrence_rules:[\s\S]*notification_preferences:/);
  assert.match(editLinks, /case 'custom_holiday':\s*return `\/holidays\/\$\{item\.id\}\/edit`/);
});

test("viewport exposes physical safe areas for notched devices", () => {
  const layoutSource = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
  assert.match(layoutSource, /viewportFit:\s*"cover"/);
  assert.match(appearanceCss, /padding-right:\s*max\(var\(--m3-space-2\),\s*env\(safe-area-inset-right\)\)/);
  assert.match(appearanceCss, /padding-left:\s*max\(var\(--m3-space-2\),\s*env\(safe-area-inset-left\)\)/);
  assert.match(appearanceCss, /\.m3-app-bar\s*\{[^}]*padding-top:\s*max\(var\(--m3-space-2\),\s*env\(safe-area-inset-top\)\)/);
});

test("the shared expressive app bar keeps the active page title visible and fills on scroll", () => {
  assert.match(appShellSource, /<M3AppBar[\s\S]*?title=\{title \?\? 'RemindME'\}/);
  assert.doesNotMatch(appBarSource, /m3-app-bar-title" aria-current=/);
  assert.match(appBarSource, /window\.addEventListener\('scroll', syncScrollState, \{ passive: true \}\)/);
  assert.match(appBarSource, /data-scrolled=\{scrolled\}/);
  assert.match(appearanceCss, /\.m3-app-bar\[data-scrolled='true'\]\s*\{[^}]*background:\s*var\(--m3-surface-container\)/);
  assert.match(appearanceCss, /\.m3-app-bar\[data-variant='medium-flexible'\]/);
  assert.match(appearanceCss, /\.m3-app-bar\[data-variant='large-flexible'\]/);
  const typographyBySelector = [
    [".m3-app-bar-title", "title-large"],
    [".m3-app-bar-subtitle", "label-medium"],
    [".m3-app-bar[data-variant='medium-flexible'] .m3-app-bar-title", "headline-medium"],
    [".m3-app-bar[data-variant='medium-flexible'] .m3-app-bar-subtitle", "label-large"],
    [".m3-app-bar[data-variant='large-flexible'] .m3-app-bar-title", "display-small"],
    [".m3-app-bar[data-variant='large-flexible'] .m3-app-bar-subtitle", "title-medium"],
  ];
  for (const [selector, role] of typographyBySelector) {
    const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rule = [...appearanceCss.matchAll(new RegExp(`(?:^|\\})\\s*${escapedSelector}\\s*\\{([^}]*)\\}`, "gm"))]
      .map((match) => match[1])
      .find((body) => body.includes("font-size:")) ?? "";
    assert.match(rule, new RegExp(`font-size:\\s*var\\(--m3-type-${role}-size\\)`), `${selector} size role`);
    assert.match(rule, new RegExp(`line-height:\\s*var\\(--m3-type-${role}-line-height\\)`), `${selector} line-height role`);
    assert.match(rule, new RegExp(`font-weight:\\s*var\\(--m3-type-${role}-weight\\)`), `${selector} weight role`);
    assert.match(rule, new RegExp(`letter-spacing:\\s*var\\(--m3-type-${role}-tracking\\)`), `${selector} tracking role`);
  }
  assert.doesNotMatch(appearanceCss, /\.m3-page-context/);
});

test("the subscription service card uses a shrinkable single-column grid at phone widths", () => {
  assert.match(subscriptionCreateSource, /m3-card grid grid-cols-1 gap-5 p-5/);
  assert.match(appearanceCss, /\.m3-datepicker-field\s*\{[^}]*min-width:\s*0;[^}]*max-width:\s*100%/);
});

test("templates persist recurrence and notification defaults and pass them to compatible forms", () => {
  const templateSource = readFileSync(new URL("../src/app/templates/page.tsx", import.meta.url), "utf8");
  const taskSource = readFileSync(new URL("../src/app/tasks/new/page.tsx", import.meta.url), "utf8");
  const subscriptionSource = readFileSync(new URL("../src/app/subscriptions/new/page.tsx", import.meta.url), "utf8");
  const notificationDefaultsSource = readFileSync(new URL("../src/lib/notification-preferences.ts", import.meta.url), "utf8");

  assert.match(templateSource, /recurrence_frequency: newFrequency/);
  assert.doesNotMatch(templateSource, /after_occurrences|on_date/);
  assert.match(templateSource, /default_channels: newChannels/);
  assert.match(templateSource, /default_lead_time: newLeadTime/);
  assert.match(templateSource, /query\.set\('frequency'/);
  assert.match(templateSource, /query\.set\('ends', 'never'\)/);
  assert.match(templateSource, /Choose a stop date or number of repeats after you use it/);
  assert.match(templateSource, /query\.set\('channels'/);
  assert.match(taskSource, /searchParams\.get\('frequency'\)/);
  assert.match(subscriptionSource, /searchParams\.get\('frequency'\)/);
  assert.match(notificationDefaultsSource, /applyTemplateNotificationDefaults/);
});

test("modal initial focus skips hidden and inert controls", () => {
  const modalSource = readFileSync(new URL("../src/components/ui/Modal.tsx", import.meta.url), "utf8");

  assert.match(modalSource, /querySelectorAll<HTMLElement>\([\s\S]*?input:not\(\[type="hidden"\]\)/);
  assert.match(modalSource, /element\.closest\('\[hidden\], \[inert\], \[aria-hidden="true"\]'\)/);
  assert.match(modalSource, /window\.getComputedStyle\(element\)/);
  assert.match(modalSource, /element\.getClientRects\(\)\.length > 0/);
});

test("Material Symbol adapters stay decorative by default and preserve explicit labels", () => {
  const markup = renderToStaticMarkup(
    createElement(
      Fragment,
      null,
      createElement(Search, { key: "search", size: 20 }),
      createElement(CheckCircle2, { key: "completed", "aria-label": "Completed" }),
      createElement(Circle, { key: "light", strokeWidth: 1.7 }),
      createElement(Circle, { key: "explicit", strokeWidth: 1.7, weight: 650 }),
    ),
  );

  assert.match(markup, /aria-hidden="true"[^>]*>search<\/span>/);
  assert.match(markup, /aria-label="Completed" role="img">check_circle<\/span>/);
  assert.match(markup, /--m3-symbol-weight:300[^>]*>radio_button_unchecked<\/span>/);
  assert.match(markup, /--m3-symbol-weight:650[^>]*>radio_button_unchecked<\/span>/);
});

test("M3 toolbar exposes a labeled horizontal toolbar landmark", () => {
  const markup = renderToStaticMarkup(
    createElement(M3Toolbar, {
      "aria-label": "Primary actions",
    }, createElement("button", { type: "button" }, "Save")),
  );

  assert.match(markup, /role="toolbar"/);
  assert.match(markup, /aria-label="Primary actions"/);
  assert.match(markup, /aria-orientation="horizontal"/);
});

test("M3 split button defines token-based expressive shape states and reduced motion", () => {
  assert.match(splitButtonCss, /gap:\s*var\(--m3-space-0-5\)/);
  assert.match(splitButtonCss, /border-start-start-radius:\s*var\(--m3-split-trigger-leading-radius,/);
  assert.match(splitButtonSource, /useInteractiveSpringValue\(/);
  assert.match(splitButtonSource, /element\.getAttribute\('aria-expanded'\) === 'true'\) return size \/ 2/);
  assert.match(splitButtonCss, /@media \(hover: hover\)[\s\S]*?\.root:hover \.primary/);
  assert.match(splitButtonCss, /\.root:is\(:focus-within,\s*:active\) \.primary/);
  assert.match(splitButtonCss, /prefers-reduced-motion:\s*reduce/);
  assert.match(splitButtonCss, /\.menuItem:disabled,[\s\S]*?color:\s*color-mix\(in srgb, var\(--m3-on-surface\) var\(--m3-opacity-disabled-content\), transparent\)/);
  assert.doesNotMatch(splitButtonCss.match(/\.menuItem:disabled,[\s\S]*?\n\}/)?.[0] ?? "", /opacity:\s*var\(--m3-opacity-disabled\)/);
});

test("M3 split-button initial focus uses one edge-aware open effect", () => {
  assert.match(splitButtonSource, /initialFocusEdge = useRef<'first' \| 'last'>\('first'\)/);
  assert.match(splitButtonSource, /initialFocusEdge\.current === 'last' \? items\.at\(-1\) : items\[0\]/);
  const openMenuSource = splitButtonSource.split("const openMenu = ")[1]?.split("const closeMenu = ")[0] ?? "";
  assert.match(openMenuSource, /initialFocusEdge\.current = edge\s*setOpen\(true\)/);
  assert.doesNotMatch(splitButtonSource, /requestAnimationFrame\(\(\) => \{\s*const items/);
});

test("FAB create menu closes when the responsive layout hides it", () => {
  assert.match(fabMenuSource, /matchMedia\('\(min-width: 600px\)'\)/);
  assert.match(fabMenuSource, /closeWhenHidden[\s\S]*?if \(!desktopViewport\.matches\) return\b[;]?[\s\S]*?setOpen\(false\)/);
  assert.match(fabMenuSource, /desktopViewport\.addEventListener\('change', closeWhenHidden\)/);
  assert.match(fabMenuCss, /@media \(min-width: 600px\)\s*\{\s*\.root\s*\{\s*display: none;/);
});

test("account restore feedback distinguishes partial import failures", () => {
  assert.match(settingsSource, /const errorCount = Array\.isArray\(data\.errors\) \? data\.errors\.length : 0/);
  assert.match(settingsSource, /errorCount \? `\$\{summary\}; \$\{errorCount\} items could not be restored\.` : summary/);
  assert.match(settingsSource, /errorCount \? 'error' : 'success'/);
});

test("account backup supports settings-only exports and optional settings restoration", () => {
  assert.doesNotMatch(settingsSource, /payload\.reminders\.length\s*===\s*0/);
  assert.match(settingsSource, /restoreSettings: restoreImportedSettings/);
  assert.match(settingsSource, /Also restore account settings from the backup/);
  assert.match(settingsSource, /settingsRestored \? '; account settings restored' : ''/);
  assert.match(settingsSource, /if \(settingsRestored && backup\.settings\)/);
  assert.match(settingsSource, /setTimezone\(backup\.settings\.timezone\)/);
  assert.match(settingsSource, /setDefaultChannels\(backup\.settings\.default_channels\)/);
  const importRoute = readFileSync(new URL("../src/app/api/account/import/route.ts", import.meta.url), "utf8");
  assert.match(importRoute, /settings: accountSettingsSchema\.nullable\(\)\.optional\(\)/);
  assert.match(importRoute, /if \(restoreSettings && settings\)/);
  assert.match(importRoute, /from\('user_settings'\)\.upsert\(\{\s*user_id: user\.id/);
  assert.match(importRoute, /settingsRestored: Boolean\(restoreSettings && settings\)/);
});

test("person, subscription, and task edits pass blank notes so saved notes can be cleared", () => {
  for (const source of [personEditSource, subscriptionEditSource, taskEditSource]) {
    assert.match(source, /notes,\s*(?:\n|})/);
    assert.doesNotMatch(source, /notes:\s*notes\s*\|\|\s*undefined/);
  }
  assert.match(reminderActionsSource, /update\(\{[\s\S]*?notes:\s*parsedPayload\.notes/);
});

test("People add and edit validate custom relationships when Other is selected", () => {
  const valid = { name: " Alex ", birthdate: "2000-01-02T09:30", relationship: "other", customRelationship: "Partner" };
  assert.deepEqual(validatePersonForm(valid), {});
  assert.deepEqual(validatePersonForm({ ...valid, customRelationship: "  " }), {
    customRelationship: "Enter the custom relationship.",
  });
  assert.deepEqual(validatePersonForm({ ...valid, relationship: "friend", customRelationship: "" }), {});
  assert.deepEqual(validatePersonForm({ ...valid, name: "", birthdate: "", customRelationship: "" }), {
    name: "Enter a name.",
    birthdate: "Choose the birth date and time.",
    customRelationship: "Enter the custom relationship.",
  });
  for (const source of [personCreateSource, personEditSource]) {
    assert.match(source, /validatePersonForm\(/);
    assert.match(source, /customRelationshipFieldError/);
    assert.match(source, /setPendingFocus\(current => \(\{ field, sequence: \(current\?\.sequence \?\? 0\) \+ 1 \}\)\)/);
    assert.match(source, /target\?\.focus\(\)/);
  }
  const avatarPickerSource = readFileSync(new URL("../src/components/ui/M3AvatarPicker.tsx", import.meta.url), "utf8");
  assert.match(avatarPickerSource, /input\.value = ''/);
  assert.match(avatarPickerSource, /Image upload failed\. Choose the image again to retry\./);
});

test("Person edit loading failures expose retry or sign-in recovery instead of a permanent spinner", () => {
  assert.match(personEditSource, /catch \(loadErr\)/);
  assert.match(personEditSource, /setLoadError\(/);
  assert.match(personEditSource, /setLoadAttempt\(attempt => attempt \+ 1\)/);
  assert.match(personEditSource, /setLoadRequiresSignIn\(unauthorized\)/);
  assert.match(personEditSource, /href=\{`\/login\?next=\$\{encodeURIComponent\(personEditPath\)\}`\}/);
  assert.match(personEditSource, /Back to People/);
});

test("post-auth redirects stay within the app and survive all login methods", () => {
  assert.equal(getSafeInternalRedirectPath("/people/person-1/edit"), "/people/person-1/edit");
  assert.equal(getSafeInternalRedirectPath("/people/person-1/edit?tab=details"), "/people/person-1/edit?tab=details");
  assert.equal(getSafeInternalRedirectPath("//attacker.example/path"), "/");
  assert.equal(getSafeInternalRedirectPath("/\\\\attacker.example/path"), "/");
  assert.equal(getSafeInternalRedirectPath("https://attacker.example/path"), "/");
  assert.equal(getSafeInternalRedirectPath(null), "/");
  const protectedRequest = new URL("https://remindme.example/people/person-1/edit?tab=details");
  const loginRedirect = getLoginRedirectUrl(protectedRequest);
  assert.equal(loginRedirect.pathname, "/login");
  assert.equal(loginRedirect.searchParams.get("next"), "/people/person-1/edit?tab=details");
  assert.equal(getAuthenticatedLoginRedirectUrl(loginRedirect).href, protectedRequest.href);
  const hostileLoginRequest = new URL("https://remindme.example/login?next=https%3A%2F%2Fattacker.example");
  assert.equal(getAuthenticatedLoginRedirectUrl(hostileLoginRequest).href, "https://remindme.example/");
  assert.match(loginSource, /router\.push\(nextPath\)/);
  assert.equal((loginSource.match(/auth\/callback\?next=\$\{encodeURIComponent\(nextPath\)\}/g) ?? []).length, 3);
  assert.match(authMiddlewareSource, /getLoginRedirectUrl\(request\.nextUrl\)/);
  assert.match(authMiddlewareSource, /getAuthenticatedLoginRedirectUrl\(request\.nextUrl\)/);
});

test("compact create menu moves focus on open and lets Tab leave", () => {
  assert.match(fabMenuSource, /if \(!open\) return;?\s*focusMenuItem\(initialFocusIndex\.current\)/);
  assert.match(fabMenuSource, /else if \(event\.key === 'Tab'\) \{\s*setOpen\(false\)/);
  assert.match(fabMenuSource, /role="menuitem" tabIndex=\{-1\}/);
  assert.ok(fabMenuSource.indexOf("className={styles.trigger}") < fabMenuSource.indexOf("role=\"menu\""));
  assert.match(fabMenuCss, /inset-block-end:\s*calc\(100% \+ var\(--m3-space-2\)\)/);
  assert.match(fabMenuSource, /aria-hidden=\{!open\}[\s\S]*?inert=\{!open\}/);
  assert.match(fabMenuCss, /prefers-reduced-motion:\s*reduce/);
  assert.match(fabMenuCss, /forced-colors:\s*active/);
});

test("app overflow menu keeps links out of the Tab sequence", () => {
  const menuStart = appShellSource.indexOf('role="menu"');
  const menuEnd = appShellSource.indexOf("</nav>", menuStart);
  const menuMarkup = menuStart >= 0 && menuEnd >= 0 ? appShellSource.slice(menuStart, menuEnd) : "";
  const menuItems = Array.from(menuMarkup.matchAll(/role="menuitem"([^>]*)>/g), ([, attributes]) => attributes);

  assert.equal(menuItems.length, 2);
  assert.ok(menuItems.every((attributes) => /tabIndex=\{-1\}/.test(attributes)));
  assert.match(appShellSource, /const target = initialMenuFocusEdge\.current === 'last' \? items\.at\(-1\) : items\[0\]/);
  assert.match(appShellSource, /event\.key !== 'ArrowDown' && event\.key !== 'ArrowUp'/);
  assert.match(appShellSource, /initialMenuFocusEdge\.current = edge[\s\S]*?setMenuOpen\(true\)/);
  assert.match(appShellSource, /onKeyDown=\{handleMenuButtonKeyDown\}/);
  assert.match(menuMarkup, /onKeyDown=\{handleMenuKeyDown\}/);
  assert.match(appShellSource, /id="main-content" className="m3-content" tabIndex=\{-1\}/);
  assert.match(routeFocusSource, /const previousPathname = useRef\(pathname\)/);
  assert.match(routeFocusSource, /previousPathname\.current === pathname[\s\S]*?document\.getElementById\('main-content'\)\?\.focus\(\)/);
  const layoutSource = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
  assert.match(layoutSource, /<RouteFocusManager \/>/);
  assert.match(layoutSource, /data-scroll-behavior="smooth"/);
});

test("app error boundary focuses the recovery message and restores page focus after retry", () => {
  assert.match(appErrorSource, /const headingRef = useRef<HTMLHeadingElement>\(null\)/);
  assert.match(appErrorSource, /headingRef\.current\?\.focus\(\)/);
  assert.match(appErrorSource, /id="error-heading" tabIndex=\{-1\}/);
  assert.match(appErrorSource, /function handleRetry\(\)[\s\S]*?new MutationObserver\([\s\S]*?if \(document\.getElementById\('error-heading'\)\) return[\s\S]*?document\.getElementById\('main-content'\)[\s\S]*?mainContent\.focus\(\)[\s\S]*?observer\.observe\(document\.body[\s\S]*?reset\(\)[\s\S]*?if \(document\.getElementById\('error-heading'\)\) headingRef\.current\?\.focus\(\)/);
  assert.match(appErrorSource, /onClick=\{handleRetry\}/);
});

test("Appearance single-choice cards render a radio dot for the selected option", () => {
  const appearancePage = readFileSync(new URL("../src/app/settings/appearance/page.tsx", import.meta.url), "utf8");

  assert.match(appearancePage, /import \{ M3Button \} from '@\/components\/ui\/Button'/);
  assert.match(appearancePage, /<M3Button variant="outlined" type="button" onClick=\{resetPreferences\}>Reset appearance/);
  assert.match(appearancePage, /type="radio"/);
  assert.match(appearancePage, /className="m3-choice-indicator" aria-hidden="true" \/>/);
  assert.doesNotMatch(appearancePage, /<Check\s/);
  assert.match(appearanceCss, /\.m3-choice:has\(input:checked\) \.m3-choice-indicator\s*\{\s*border-color:\s*var\(--m3-on-primary-container\)/);
  assert.match(appearanceCss, /\.m3-choice:has\(input:checked\) \.m3-choice-indicator::after\s*\{[^}]*width:\s*0\.625rem;[^}]*height:\s*0\.625rem;[^}]*border-radius:\s*50%;/s);
  assert.match(appearanceCss, /\.m3-choice:has\(input:checked\) \.m3-choice-indicator::after\s*\{[^}]*background:\s*var\(--m3-on-primary-container\)/s);
});

test("compact bottom navigation abbreviates only visually and keeps the full accessible name", () => {
  assert.match(navigationSource, /label: 'Subscriptions', compactLabel: 'Subs'/);
  assert.match(appShellSource, /aria-label=\{label\}/);
  assert.match(appShellSource, /className="m3-nav-label-compact" aria-hidden="true"/);
  assert.match(appearanceCss, /@media \(max-width: 360px\)\s*\{\s*\.m3-bottom-nav \.m3-nav-label-compactable\s*\{\s*display: none/);
  assert.match(appearanceCss, /\.m3-bottom-nav \.m3-nav-label-compact\s*\{\s*display: inline/);
});

test("create and edit forms use the shared Material date/time fields", () => {
  assert.ok(dateTimeRouteSources.every((source) => source.includes("<M3DateTimeField")));
  assert.ok(dateTimeRouteSources.every((source) => !source.includes('type="datetime-local"')));
});

test("person create and edit forms use the same accessible Material avatar picker", () => {
  assert.match(personCreateSource, /<M3AvatarPicker value=\{avatarUrl\} onChange=\{setAvatarUrl\} onError=\{setError\} \/>/);
  assert.match(personEditSource, /<M3AvatarPicker value=\{avatarUrl\} onChange=\{setAvatarUrl\} onError=\{setError\} \/>/);
  assert.doesNotMatch(personCreateSource, /type="file"/);
  assert.doesNotMatch(personEditSource, /type="file"/);

  const markup = renderToStaticMarkup(createElement(M3AvatarPicker, {
    value: "",
    onChange() {},
    onError() {},
  }));
  assert.match(markup, /aria-busy="false"/);
  assert.match(markup, /aria-label="Choose avatar image"/);
  assert.ok(markup.includes('accept="image/*"'));
  assert.match(markup, /Choose image/);
});

test("invalid date/time submissions focus the first invalid field across create and edit forms", () => {
  const dateTimeField = readFileSync(new URL("../src/components/ui/M3DateTimeField.tsx", import.meta.url), "utf8");
  assert.match(dateTimeField, /focusRef\?: Ref<HTMLFieldSetElement>/);
  assert.match(dateTimeField, /<fieldset ref=\{focusRef\} tabIndex=\{-1\} className=\{`m3-date-time-fieldset/);
  for (const source of dateTimeRouteSources) {
    assert.match(source, /<form noValidate onSubmit=\{handleSubmit\}/);
    assert.ok(/nameInputRef\.current\?\.focus\(\)/.test(source) || /setPendingFocus\(/.test(source));
    assert.ok(/FieldRef\.current\?\.focus\(\)/.test(source) || /setPendingFocus\(/.test(source));
    assert.match(source, /error=\{\w+FieldError \|\| undefined\}/);
  }
  assert.match(appearanceCss, /\.m3-date-time-fieldset:focus-visible\s*\{[^}]*outline: 3px solid var\(--m3-primary\)/s);
});

test("calendar agenda and expanded navigation align with the reading direction", () => {
  const agendaCard = appearanceCss.match(/\.m3-calendar-agenda-day\s*\{[^}]*\}/)?.[0] ?? "";
  const expandedNavLinks = [...appearanceCss.matchAll(/\.m3-nav-link\s*\{[^}]*\}/g)].map(([rule]) => rule);
  assert.match(agendaCard, /text-align:\s*start/);
  assert.ok(expandedNavLinks.some((rule) => /text-align:\s*start/.test(rule)));
  assert.doesNotMatch(agendaCard, /text-align:\s*left/);
  assert.equal((appearanceCss.match(/margin-inline-start:\s*var\(--m3-space-2\)/g) ?? []).length, 2);
});

test("shared date fields use compact modal and larger docked Material picker variants", () => {
  const dateFieldSource = readFileSync(new URL("../src/components/ui/M3DateField.tsx", import.meta.url), "utf8");
  const dateTimeSource = readFileSync(new URL("../src/components/ui/M3DateTimeField.tsx", import.meta.url), "utf8");

  assert.match(dateFieldSource, /variant\?: 'docked' \| 'modal' \| 'modal-input' \| 'fullscreen'/);
  assert.match(dateFieldSource, /\(max-width: 599px\)/);
  assert.match(dateFieldSource, /compactViewport \? 'modal' : 'docked'/);
  assert.match(dateTimeSource, /dateVariant\?: 'docked' \| 'modal' \| 'modal-input' \| 'fullscreen'/);
});

test("date-field descriptions drop a cleared error while preserving original and supporting IDs", () => {
  const originalDescription = null;
  const withShadowDescription = mergeDateFieldDescriptionIds(originalDescription, "renewal-picker-description");
  const afterClear = mergeDateFieldDescriptionIds(originalDescription, undefined);
  const dateFieldSource = readFileSync(new URL("../src/components/ui/M3DateField.tsx", import.meta.url), "utf8");

  assert.equal(withShadowDescription, "renewal-picker-description");
  assert.equal(afterClear, null);
  assert.equal(mergeDateFieldDescriptionIds(null, undefined, undefined), null);
  assert.equal(
    resolveDateFieldDescriptionText("renewal-help", "renewal-error", (id) => ({ "renewal-help": "Choose a date", "renewal-error": "Date is required" })[id]),
    "Choose a date Date is required",
  );
  assert.equal(resolveDateFieldDescriptionText("missing-description", undefined, () => null), null);
  assert.match(dateFieldSource, /useRef<string \| null \| undefined>\(undefined\)/);
  assert.match(dateFieldSource, /originalDescriptionRef\.current === undefined/);
  assert.match(dateFieldSource, /resolveDateFieldDescriptionText\(/);
  assert.match(dateFieldSource, /data-m3-date-description/);
  assert.match(dateFieldSource, /aria-describedby', mergedDescription/);
});

test("time fields use the expressive scroll picker inline and retain modal dial/input variants", () => {
  const timeFieldSource = readFileSync(new URL("../src/components/ui/M3TimeField.tsx", import.meta.url), "utf8");

  assert.match(timeFieldSource, /variant = 'inline'/);
  assert.match(timeFieldSource, /type="scroll"[\s\S]*?inline/);
  assert.match(timeFieldSource, /format=\{timeFormat\}/);
  assert.match(timeFieldSource, /getLocaleTimeFormat\(APP_LOCALE\)/);
  assert.match(timeFieldSource, /variant === 'modal-input' \? 'input' : 'dial'/);
  assert.match(timeFieldSource, /<fieldset[\s\S]*?<legend className="sr-only">\{label\}<\/legend>/);
});

test("inline time picker exposes its group ID and linked validation state", () => {
  const timeFieldSource = readFileSync(new URL("../src/components/ui/M3TimeField.tsx", import.meta.url), "utf8");

  assert.match(timeFieldSource, /<fieldset[\s\S]*?id=\{id\}[\s\S]*?aria-invalid=\{invalid \|\| undefined\}[\s\S]*?aria-describedby=\{describedBy\}/);
  assert.match(timeFieldSource, /<legend className="sr-only">\{label\}<\/legend>/);
  assert.match(timeFieldSource, /ariaLabel=\{label\}/);
});

test("date/time validation reaches the native date input and internal time controls", () => {
  const dateField = readFileSync(new URL("../src/components/ui/M3DateField.tsx", import.meta.url), "utf8");
  const dateTimeField = readFileSync(new URL("../src/components/ui/M3DateTimeField.tsx", import.meta.url), "utf8");
  const timeField = readFileSync(new URL("../src/components/ui/M3TimeField.tsx", import.meta.url), "utf8");

  assert.match(dateField, /\.mtrl-datepicker__input/);
  assert.match(dateField, /setAttribute\('aria-invalid', 'true'\)/);
  assert.match(dateField, /setAttribute\('aria-describedby', mergedDescription\)/);
  assert.match(dateTimeField, /descriptionText=\{error\}/);
  assert.match(dateTimeField, /role="alert"/);
  assert.match(dateTimeField, /error=\{error\}/);
  assert.match(timeField, /'\[role="spinbutton"\]'/);
  assert.match(timeField, /'input\[type="number"\]\[data-type\]'/);
  assert.match(timeField, /\.mtrl-time-picker__selectors\[role="radiogroup"\]/);
  assert.match(timeField, /\.mtrl-time-picker__period\[role="radiogroup"\]/);
  assert.match(timeField, /target\.setAttribute\('aria-invalid', 'true'\)/);
  assert.match(timeField, /target\.setAttribute\('aria-describedby', descriptionId\)/);
  assert.match(timeField, /description\.textContent = descriptionText/);
  assert.match(timeField, /new MutationObserver\(synchronize\)/);
  assert.match(timeField, /aria-describedby=\{describedBy\}/);
  assert.match(timeField, /data-invalid=\{invalid \|\| undefined\}/);
});

test("reminder notification edits stay local while account defaults are saved in Settings", () => {
  assert.match(notificationPrefsSource, /const PREFS_STORAGE_KEY = 'defaultPrefsMatrix'/);
  assert.match(notificationPrefsSource, /safeGetPreference\(PREFS_STORAGE_KEY\)/);
  assert.doesNotMatch(notificationPrefsSource, /localStorage\.setItem\(PREFS_STORAGE_KEY/);
  assert.match(settingsSource, /from\('user_settings'\)\.upsert\(/);
  assert.match(settingsSource, /localStorage\.setItem\('defaultChannels'/);
  assert.match(settingsSource, /if \(loadingAccountSettings \|\| accountSettingsError\)/);
  assert.match(settingsSource, /disabled=\{loading \|\| loadingAccountSettings \|\| accountSettingsError\}/);
  assert.match(settingsSource, /if \(data\.timezone\) setTimezone\(data\.timezone\)/);
});

test("selected appearance choices keep supporting text on the selected container foreground", () => {
  assert.match(appearanceCss, /\.m3-choice:has\(input:checked\) \.text-on-surface-variant\s*\{\s*color:\s*var\(--m3-on-primary-container\)/);
});

test("appearance palettes keep equal tracks and center the final wide-screen row", () => {
  const appearancePage = readFileSync(new URL("../src/app/settings/appearance/page.tsx", import.meta.url), "utf8");

  assert.match(appearancePage, /<fieldset className="m3-palette-fieldset">[\s\S]*?<legend[^>]*>Curated color palettes<\/legend>/);
  assert.match(appearancePage, /type="radio"[\s\S]*?name="appearance-palette"[\s\S]*?checked=\{selected\}[\s\S]*?onChange=\{\(\) => updatePreferences\(\{ seed: palette\.seed \}\)\}/);
  assert.match(appearanceCss, /\.m3-palette-choice:has\(input:focus-visible\)\s*\{[^}]*outline:\s*3px solid var\(--m3-primary\)/s);
  assert.doesNotMatch(appearancePage, /aria-pressed=\{selected\}/);
  assert.match(appearanceCss, /\.m3-palette-grid\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(appearancePage, /m3-appearance-color-section/);
  assert.match(appearanceCss, /\.m3-appearance-color-section\s*\{\s*container:\s*appearance-palette \/ inline-size/);
  assert.match(appearanceCss, /@container appearance-palette \(min-width: 30rem\)[\s\S]*?\.m3-palette-grid\s*\{\s*grid-template-columns:\s*repeat\(6, minmax\(0, 1fr\)\)/);
  assert.match(appearanceCss, /\.m3-palette-choice:nth-last-child\(2\):nth-child\(4\)\s*\{\s*grid-column:\s*2 \/ span 2/);
  assert.match(appearanceCss, /\.m3-palette-choice:last-child:nth-child\(odd\)\s*\{\s*grid-column:\s*4 \/ span 2/);
});

test("appearance theme mode choices center each label inside equal-width controls", () => {
  assert.match(appearanceCss, /\.m3-theme-mode-choice-group \.m3-choice-grid\s*\{\s*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(appearanceCss, /\.m3-theme-mode-choice-group \.m3-choice\s*\{[^}]*align-content:\s*center;[^}]*justify-content:\s*center;[^}]*text-align:\s*center;/);
  assert.match(appearanceCss, /\.m3-theme-mode-choice-group \.m3-choice > span:last-child\s*\{[^}]*align-items:\s*center;[^}]*justify-content:\s*center;[^}]*text-align:\s*center;/);
});

test("appearance preview wraps at the app-content breakpoint", () => {
  assert.match(appearanceCss, /@container app-content \(max-width: 44rem\)\s*\{[\s\S]*?\.m3-appearance-preview\s*\{\s*align-items:\s*flex-start;\s*flex-direction:\s*column;/);
  assert.match(appearanceCss, /@container app-content \(max-width: 44rem\)\s*\{[\s\S]*?\.m3-preview-surface\s*\{\s*width:\s*100%;\s*min-width:\s*0;\s*flex-wrap:\s*wrap;/);
  assert.match(appearanceCss, /@media \(max-width: 599px\)\s*\{[\s\S]*?\.m3-appearance-preview\s*\{\s*align-items:\s*flex-start;\s*flex-direction:\s*column;/);
  assert.match(appearanceCss, /@media \(max-width: 599px\)\s*\{[\s\S]*?\.m3-preview-surface\s*\{\s*width:\s*100%;\s*min-width:\s*0;\s*flex-wrap:\s*wrap;/);
});

test("M3 tab indicator uses a retargetable spatial spring and honors reduced motion", () => {
  const markup = renderToStaticMarkup(createElement(M3Tabs, {
    value: "in_app",
    options: [
      { value: "in_app", label: "In-app" },
      { value: "missed", label: "Missed" },
    ],
    onChange: () => {},
    "aria-label": "Notification views",
    idPrefix: "notification-view",
  }));

  assert.match(tabsSource, /new PhysicsSpring\(target, MOTION_SPRINGS\[scheme\]\.default\.spatial\)/);
  assert.match(tabsSource, /spring\.retarget\(target\)/);
  assert.match(tabsSource, /if \(reduced\)\s*\{\s*const settled = spring\.finish\(\)\.position/s);
  assert.match(markup, /role="tablist" aria-label="Notification views"/);
  assert.match(markup, /class="m3-tabs-indicator" aria-hidden="true" data-visible="false"/);
  assert.match(appearanceCss, /\.m3-tabs\s*\{[^}]*position:\s*relative/s);
  assert.match(appearanceCss, /\.m3-tabs-indicator\s*\{[^}]*transform: translateX\(var\(--m3-tabs-indicator-x, 0px\)\)/s);
  assert.doesNotMatch(appearanceCss, /\.m3-tab::before\s*\{[^}]*transition:\s*transform/s);
});

test("saved-holiday load failures have a retry path and cannot appear as an empty list", () => {
  assert.match(holidaysSource, /error: userError\s*\}\s*=\s*await supabase\.auth\.getUser\(\)/);
  assert.match(holidaysSource, /if \(userError\) throw userError/);
  assert.match(holidaysSource, /const \{ data, error \} = await supabase[\s\S]*?if \(error\) throw error/);
  assert.match(holidaysSource, /setSubscribedError\('Your saved holiday reminders could not be loaded/);
  assert.match(holidaysSource, /loadingSubscribed \? \([\s\S]*?subscribedError \? \([\s\S]*?onClick=\{\(\) => void loadSubscribed\(\)\}/);
});

test("saved custom holidays link directly to their editor with an accessible M3 action", () => {
  assert.match(holidaysSource, /href=\{`\/holidays\/\$\{s\.id\}\/edit`\}/);
  assert.match(holidaysSource, /aria-label=\{`Edit \$\{s\.name\} holiday reminder`\}/);
  assert.match(holidaysSource, /<M3ButtonLink[\s\S]*?variant="text"[\s\S]*?size="xs"[\s\S]*?className="shrink-0"[\s\S]*?Edit/);
});

test("expressive emphasized typography uses role-specific M3 weights and tracking", () => {
  assert.doesNotMatch(appearanceCss, /--m3-type-emphasized-weight/);
  assert.match(appearanceCss, /\.m3-type-display-large-emphasized,[\s\S]*?\.m3-type-body-small-emphasized \{ font-weight: var\(--m3-type-weight-medium\); \}/);
  assert.match(appearanceCss, /\.m3-type-title-medium-emphasized,[\s\S]*?\.m3-type-label-small-emphasized \{ font-weight: var\(--m3-type-weight-bold\); \}/);
  assert.match(appearanceCss, /\.m3-type-display-large-emphasized,[\s\S]*?\.m3-type-title-large-emphasized \{ letter-spacing: 0; \}/);
  assert.match(appearanceCss, /\.m3-type-title-medium-emphasized,[\s\S]*?\.m3-type-body-large-emphasized \{ letter-spacing: 0\.0094rem; \}/);
  assert.match(appearanceCss, /\.m3-stat-count\s*\{[^}]*font-weight: var\(--m3-type-weight-medium\)/s);
  assert.match(appearanceCss, /\.m3-section-heading\s*\{[^}]*font-weight: var\(--m3-type-weight-medium\)/s);
  assert.match(appearanceCss, /\.m3-tab\[aria-selected="true"\]\s*\{[^}]*font-weight: var\(--m3-type-weight-bold\)/s);
  assert.match(appearanceCss, /\.m3-template-copy h2\s*\{[^}]*font-weight: var\(--m3-type-weight-bold\)/s);
  const deleteDetailSources = [
    readFileSync(new URL("../src/app/people/[id]/PersonDetailClient.tsx", import.meta.url), "utf8"),
    readFileSync(new URL("../src/app/subscriptions/[id]/SubscriptionDetailClient.tsx", import.meta.url), "utf8"),
    readFileSync(new URL("../src/app/tasks/[id]/TaskDetailClient.tsx", import.meta.url), "utf8"),
  ];
  const holidayEditSource = readFileSync(new URL("../src/app/holidays/[id]/edit/page.tsx", import.meta.url), "utf8");
  const mobileHintSource = readFileSync(new URL("../src/components/MobileAppHint.tsx", import.meta.url), "utf8");
  const brandImageSource = readFileSync(new URL("../src/components/ui/ResilientBrandImage.tsx", import.meta.url), "utf8");
  assert.ok(deleteDetailSources.every((source) => source.includes("m3-type-body-medium-emphasized")));
  assert.doesNotMatch(settingsSource + mobileHintSource + brandImageSource + deleteDetailSources.join("\n"), /font-semibold/);
  assert.match(personCreateSource, /className="m3-page-description"/);
  assert.match(subscriptionCreateSource, /className="m3-page-description"/);
  assert.match(newHolidaySource, /className="m3-page-description"/);
  assert.match(holidayEditSource, /className="m3-page-description"/);
});

test("baseline and emphasized type tracking match Google's M3 tokens", () => {
  const trackingTokens = {
    "display-large": [-0.2, 0],
    "display-medium": [0, 0],
    "display-small": [0, 0],
    "headline-large": [0, 0],
    "headline-medium": [0, 0],
    "headline-small": [0, 0],
    "title-large": [0, 0],
    "title-medium": [0.2, 0.15],
    "title-small": [0.1, 0.1],
    "body-large": [0.5, 0.15],
    "body-medium": [0.2, 0.25],
    "body-small": [0.4, 0.4],
    "label-large": [0.1, 0.1],
    "label-medium": [0.5, 0.5],
    "label-small": [0.5, 0.5],
  };

  for (const [role, [baselineSp, emphasizedSp]] of Object.entries(trackingTokens)) {
    const cssRem = (trackingSp) => (trackingSp / 16).toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
    const token = new RegExp(`--m3-type-${role}-tracking:\\s*${cssRem(baselineSp)}(?:rem)?;`);
    const emphasized = new RegExp(`\\.m3-type-${role}-emphasized[^}]*letter-spacing:\\s*${cssRem(emphasizedSp)}(?:rem)?;`);
    assert.match(appearanceCss, token, `${role} baseline tracking`);
    assert.match(appearanceCss, emphasized, `${role} emphasized tracking`);
  }
});

test("M3 typography loads locally bundled Roboto families with a mono utility face", () => {
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  const css = readFileSync("src/app/globals.css", "utf8");
  assert.match(layout, /import localFont from "next\/font\/local"/);
  assert.match(layout, /src: "\.\.\/\.\.\/public\/fonts\/roboto-latin-wght-normal\.woff2"[\s\S]*?variable: "--font-roboto"[\s\S]*?weight: "100 900"/);
  assert.match(layout, /src: "\.\.\/\.\.\/public\/fonts\/roboto-mono-latin-wght-normal\.woff2"[\s\S]*?variable: "--font-roboto-mono"[\s\S]*?weight: "100 700"/);
  assert.equal(readFileSync("public/fonts/roboto-latin-wght-normal.woff2").subarray(0, 4).toString(), "wOF2");
  assert.equal(readFileSync("public/fonts/roboto-mono-latin-wght-normal.woff2").subarray(0, 4).toString(), "wOF2");
  assert.match(readFileSync("public/fonts/ROBOTO-OFL.txt", "utf8"), /SIL OPEN FONT LICENSE/);
  assert.match(readFileSync("public/fonts/ROBOTO-MONO-OFL.txt", "utf8"), /SIL OPEN FONT LICENSE/);
  assert.match(css, /--font-sans: var\(--font-roboto\)/);
  assert.match(css, /--mtrl-ref-typeface-plain: var\(--font-roboto\), sans-serif/);
  assert.match(css, /--mtrl-ref-typeface-brand: var\(--font-roboto\), sans-serif/);
  assert.match(css, /--font-mono: var\(--font-roboto-mono\)/);
});

test("template recurrence stop conditions are chosen on the reminder form", () => {
  const templateSource = readFileSync(new URL("../src/app/templates/page.tsx", import.meta.url), "utf8");

  assert.doesNotMatch(templateSource, /after_occurrences|on_date|newRecurrenceEnds/);
  assert.match(templateSource, /query\.set\('ends', 'never'\)/);
  assert.match(templateSource, /Choose a stop date or number of repeats after you use it/);
});

test("calendar reminder dots retain user colors with a theme-contrast edge", () => {
  assert.match(calendarCss, /\.m3-calendar-dot\s*\{[^}]*background:\s*var\(--m3-primary\);[^}]*box-shadow:\s*0 0 0 1px var\(--m3-on-surface\)/s);
  assert.match(calendarCss, /\.m3-calendar-day-selected \.m3-calendar-dot\s*\{\s*box-shadow:\s*0 0 0 1px var\(--m3-on-primary-container\)/);
});

test("compact month and week calendars keep 48px day targets and hint that they scroll", () => {
  const calendarSource = readFileSync(new URL("../src/components/Calendar.tsx", import.meta.url), "utf8");
  const compactCalendar = calendarCss.match(/^@container m3-calendar \(max-width: 28rem\)\s*\{([\s\S]*?)^\}/m)?.[1] ?? "";

  assert.match(calendarSource, /m3-calendar-scroll-hint[^>]*>Swipe or scroll horizontally to see all days\./);
  assert.match(calendarSource, /view === 'month' \|\| view === 'week'[\s\S]*?m3-calendar-scroll-hint/);
  assert.match(calendarCss, /\.m3-calendar-days-scroll\s*\{[^}]*overflow-x:\s*auto/s);
  assert.match(calendarCss, /\.m3-calendar-weekdays,[\s\S]*?\.m3-calendar-grid-row\s*\{[^}]*min-width:\s*23\.1rem;[^}]*grid-template-columns:\s*repeat\(7, minmax\(3rem, 1fr\)\)/);
  assert.match(calendarCss, /\.m3-calendar-scroll-hint\s*\{\s*display:\s*none/);
  assert.match(calendarCss, /@container m3-calendar \(max-width: 28rem\)\s*\{[\s\S]*?\.m3-calendar \.m3-calendar-scroll-hint\s*\{\s*display:\s*block/);
  assert.doesNotMatch(compactCalendar, /overflow-x:\s*hidden|min-width:\s*0|min-height:\s*2\.75rem/);
});

test("task edit exposes yearly recurrence already supported by task creation and actions", () => {
  const taskEditSource = readFileSync(new URL("../src/app/tasks/[id]/edit/page.tsx", import.meta.url), "utf8");
  const taskCreateSource = readFileSync(new URL("../src/app/tasks/new/page.tsx", import.meta.url), "utf8");
  const actionsSource = readFileSync(new URL("../src/app/actions/reminders.ts", import.meta.url), "utf8");

  assert.match(taskEditSource, /useState<'none' \| 'daily' \| 'weekly' \| 'monthly' \| 'yearly'>/);
  assert.match(taskEditSource, /\{ value: 'yearly', label: 'Yearly' \}/);
  assert.match(taskCreateSource, /\{ value: 'yearly', label: 'Yearly' \}/);
  assert.match(actionsSource, /frequency: z\.enum\(\['none', 'daily', 'weekly', 'monthly', 'yearly', 'custom_days'\]\)/);
});

test("shared text fields define hover, error, and component-specific disabled states", () => {
  assert.match(appearanceCss, /--m3-density-field-min-height:\s*3\.5rem/);
  assert.match(appearanceCss, /\[data-density="compact"\]\s*\{[\s\S]*?--m3-density-field-min-height:\s*3rem/);
  assert.match(appearanceCss, /\.m3-field:hover:not\(:disabled\)[^{]*\{\s*border-color:\s*var\(--m3-on-surface\)/);
  assert.match(appearanceCss, /\.m3-field:is\(\[aria-invalid="true"\], :user-invalid\)\s*\{\s*border-color:\s*var\(--m3-error\)/);
  assert.match(appearanceCss, /\.m3-field:is\(\[aria-invalid="true"\], :user-invalid\):is\(:focus, :focus-within\)[^{]*\{[\s\S]*?outline-color:\s*var\(--m3-error\)/);
  assert.match(appearanceCss, /\.m3-field:disabled\s*\{\s*cursor:\s*not-allowed;\s*color:\s*color-mix\(in srgb, var\(--m3-on-surface\) var\(--m3-opacity-disabled-content\), transparent\);\s*border-color:\s*color-mix\(in srgb, var\(--m3-on-surface\) var\(--m3-opacity-disabled-outline\), transparent\)/);
  assert.doesNotMatch(appearanceCss.match(/\.m3-field:disabled\s*\{([^}]*)\}/)?.[1] ?? "", /opacity:\s*var\(--m3-opacity-disabled\)/);
  assert.match(appearanceCss, /\.m3-text-field:has\(\.m3-field:disabled\) \.m3-text-field-label,[\s\S]*?\.m3-text-field:has\(\.m3-field:disabled\) \.m3-text-field-supporting,[\s\S]*?\.m3-text-field:has\(\.m3-field:disabled\) \.m3-text-field-leading\s*\{\s*color:\s*color-mix\(in srgb, var\(--m3-on-surface\) var\(--m3-opacity-disabled-content\), transparent\)/);
});

test("shared expressive list and clickable cards define selected, hover, focus, and pressed states", () => {
  const listSource = readFileSync(new URL("../src/components/ui/List.tsx", import.meta.url), "utf8");

  assert.match(listSource, /variant\?: 'plain' \| 'segmented'/);
  assert.match(listSource, /m3-list-segmented/);
  assert.match(listSource, /m3-list-row-interactive/);
  assert.match(listSource, /leading\?: ReactNode/);
  assert.match(listSource, /supportingText\?: ReactNode/);
  assert.match(listSource, /trailing\?: ReactNode/);
  assert.match(listSource, /lines\?: 1 \| 2 \| 3/);
  assert.match(appearanceCss, /min-height: 3\.5rem/);
  assert.match(appearanceCss, /min-height: 4\.5rem/);
  assert.match(appearanceCss, /min-height: 5\.5rem/);
  assert.match(appearanceCss, /\.m3-list-row-interactive:hover:not\(:disabled\)::after[\s\S]*?--m3-opacity-state-hover/);
  assert.match(appearanceCss, /\.m3-list-row-interactive:focus-visible[\s\S]*?outline: 3px solid var\(--m3-primary\)/);
  assert.match(appearanceCss, /\.m3-list-row-interactive:active:not\(:disabled\)::after[\s\S]*?--m3-opacity-state-pressed/);
  assert.match(appearanceCss, /\.m3-list-row-interactive\[data-selected='true'\][\s\S]*?--m3-secondary-container/);
  assert.match(appearanceCss, /\.m3-interactive-card:active:not\(:disabled\)::after[\s\S]*?--m3-opacity-state-pressed/);
  const dashboardSource = readFileSync(new URL("../src/app/DashboardClient.tsx", import.meta.url), "utf8");
  assert.match(dashboardSource, /m3-stat-card m3-interactive-card/);
  assert.match(dashboardSource, /useLocalDayClock\(initialNow\)/);
  assert.match(dashboardSource, /generateOccurrences\(reminders, cStart, cEnd, dashboardNow\)/);
  assert.match(dashboardSource, /generateOccurrences\(reminders, today, end, dashboardNow\)/);
  assert.match(dashboardSource, /useLocalDayClock\(initialNow\)/);
  const clockSource = readFileSync(new URL("../src/lib/use-local-day-clock.ts", import.meta.url), "utf8");
  assert.match(clockSource, /refreshAtLocalMidnight/);
  const dashboardPageSource = readFileSync(new URL("../src/app/page.tsx", import.meta.url), "utf8");
  assert.match(dashboardPageSource, /initialNow=\{new Date\(\)\.toISOString\(\)\}/);
  const peoplePageSource = readFileSync(new URL("../src/app/people/page.tsx", import.meta.url), "utf8");
  const peopleTableSource = readFileSync(new URL("../src/components/people/PeopleTable.tsx", import.meta.url), "utf8");
  assert.match(peoplePageSource, /initialNow=\{new Date\(\)\.toISOString\(\)\}/);
  assert.match(peopleTableSource, /getAge\(birthdate, now\)/);
  assert.match(peopleTableSource, /getDaysUntilBirthday\(birthdate, now\)/);
  const subscriptionsPageSource = readFileSync(new URL("../src/app/subscriptions/page.tsx", import.meta.url), "utf8");
  const subscriptionsTableSource = readFileSync(new URL("../src/components/subscriptions/SubscriptionsTable.tsx", import.meta.url), "utf8");
  assert.match(subscriptionsPageSource, /initialNow=\{new Date\(\)\.toISOString\(\)\}/);
  assert.match(subscriptionsTableSource, /daysUntilRenewal\(dateA, now\)/);
  const upcomingSource = readFileSync(new URL("../src/components/UpcomingPanel.tsx", import.meta.url), "utf8");
  assert.match(upcomingSource, /getRelativeTimeText\(occurrence\.date, now\)/);
  assert.match(appearanceCss, /\.m3-interactive-card:focus-visible[\s\S]*?outline: 3px solid var\(--m3-primary\)/);
});

test("list selection and disabled states are exposed and all M3 CSS tokens resolve", () => {
  const listSource = readFileSync(new URL("../src/components/ui/List.tsx", import.meta.url), "utf8");
  const shapeSource = readFileSync(new URL("../src/components/ui/ExpressiveShape.tsx", import.meta.url), "utf8");
  const symbolSource = readFileSync(new URL("../src/components/ui/MaterialSymbol.tsx", import.meta.url), "utf8");
  const runtimeM3Tokens = new Set([
    "--m3-expressive-shape",
    "--m3-expressive-shape-target",
    "--m3-button-spring-radius",
    "--m3-icon-button-spring-radius",
    "--m3-button-press-scale",
    "--m3-icon-button-press-scale",
    "--m3-disclosure-chevron-rotation",
    "--m3-stat-card-lift",
    "--m3-calendar-day-press-scale",
    "--m3-appearance-choice-press-scale",
    "--m3-symbol-fill",
    "--m3-symbol-size",
    "--m3-symbol-weight",
  ]);
  const declaredM3Tokens = new Set([...appearanceCss.matchAll(/(--m3-[a-zA-Z0-9_-]+)\s*:/g)].map((match) => match[1]));
  const referencedM3Tokens = new Set([...appearanceCss.matchAll(/var\(\s*(--m3-[a-zA-Z0-9_-]+)/g)].map((match) => match[1]));
  const undefinedM3Tokens = [...referencedM3Tokens].filter((token) => !declaredM3Tokens.has(token) && !runtimeM3Tokens.has(token)).sort();

  assert.match(listSource, /data-selected=\{selected \|\| undefined\}[\s\S]*?aria-pressed=\{selected\}/);
  assert.match(listSource, /aria-current=\{selected \? 'page' : undefined\}/);
  assert.match(shapeSource, /'--m3-expressive-shape':/);
  assert.match(shapeSource, /'--m3-expressive-shape-target':/);
  assert.match(symbolSource, /'--m3-symbol-(?:fill|size|weight)'/);
  assert.deepEqual(undefinedM3Tokens, []);
});

test("disabled M3 list actions use native button semantics", () => {
  const markup = renderToStaticMarkup(createElement(M3ListItemButton, { disabled: true }, "Unavailable action"));
  assert.match(markup, /<button[^>]*disabled=""/);
  assert.match(appearanceCss, /\.m3-list-row-interactive:disabled\s*\{[^}]*opacity:\s*var\(--m3-opacity-disabled\)/);
});

test("selectable M3 cards centralize pressed state and disabled semantics", () => {
  const markup = renderToStaticMarkup(createElement(M3SelectableCardButton, { selected: true, disabled: true, "aria-label": "Holiday reminder" }, "New Year"));
  assert.match(markup, /<button[^>]*aria-pressed="true"[^>]*disabled=""/);
  assert.match(markup, /data-selected="true"/);
  assert.match(markup, /class="m3-selectable-card m3-interactive-card"/);
  assert.match(appearanceCss, /\.m3-selectable-card:disabled\s*\{[^}]*--m3-opacity-disabled-outline[\s\S]*?--m3-opacity-disabled-content/);
});

test("holiday navigation uses the event symbol rather than the gift symbol", () => {
  assert.match(navigationSource, /href: '\/holidays', label: 'Holidays', icon: 'event'/);
});

test("category list search controls use the shared M3 field treatment", () => {
  for (const [name, id, label, source] of [
    ["people", "people-search", "Search people", readFileSync(new URL("../src/components/people/PeopleTable.tsx", import.meta.url), "utf8")],
    ["subscriptions", "subscriptions-search", "Search subscriptions", readFileSync(new URL("../src/components/subscriptions/SubscriptionsTable.tsx", import.meta.url), "utf8")],
    ["tasks", "tasks-search", "Search tasks", readFileSync(new URL("../src/components/tasks/TasksTable.tsx", import.meta.url), "utf8")],
  ]) {
    assert.match(source, /<M3TextField[\s\S]*?type="search"/, `${name} search should use the shared M3 text field`);
    assert.match(source, new RegExp(`id="${id}"`));
    assert.match(source, new RegExp(`label="${label}"`));
    assert.match(source, /leadingIcon=\{/);
  }
});

test("small icon actions keep the shared 48px hit target", () => {
  assert.match(holidaysSource, /<M3IconButton[\s\S]*?aria-label=\{`Remove \$\{s\.name\} holiday reminder`\}[\s\S]*?size="xs"/);
  assert.doesNotMatch(holidaysSource, /m3-icon-button h-8 w-8/);
  assert.match(mobileAppHintSource, /<M3IconButton[\s\S]*?aria-label="Dismiss app suggestion"[\s\S]*?size="xs"/);
  assert.doesNotMatch(mobileAppHintSource, /m3-icon-button h-9 w-9/);
  assert.match(appearanceCss, /\.m3-icon-button\s*\{[\s\S]*?width:\s*max\(var\(--m3-target-min\), var\(--m3-icon-button-width\)\);[\s\S]*?height:\s*max\(var\(--m3-target-min\), var\(--m3-icon-button-height\)\);/);
});

test("navigation actions share M3 button-link primitives without replacing link semantics", () => {
  const buttonMarkup = renderToStaticMarkup(createElement(M3ButtonLink, { href: "/people/new", variant: "tonal", size: "s", className: "route-action" }, "Add person"));
  const iconMarkup = renderToStaticMarkup(createElement(M3IconButtonLink, { href: "/search", "aria-label": "Search reminders" }, "search-icon"));
  const actionLinkPaths = [
    "../src/components/AppShell.tsx",
    "../src/components/UpcomingPanel.tsx",
    "../src/components/SelectedDayPanel.tsx",
    "../src/components/LegalDocument.tsx",
    "../src/components/ui/M3MasterDetail.tsx",
    "../src/components/ui/SplitButton.tsx",
    "../src/app/DashboardClient.tsx",
    "../src/app/holidays/page.tsx",
    "../src/app/settings/page.tsx",
    "../src/app/people/[id]/PersonDetailClient.tsx",
    "../src/app/people/[id]/edit/page.tsx",
    "../src/app/subscriptions/[id]/SubscriptionDetailClient.tsx",
    "../src/app/tasks/[id]/TaskDetailClient.tsx",
    "../src/app/error.tsx",
    "../src/app/not-found.tsx",
  ];

  assert.match(buttonMarkup, /<a[^>]*data-size="s"[^>]*class="m3-button m3-button-tonal route-action"[^>]*href="\/people\/new"[^>]*>Add person<\/a>/);
  assert.match(iconMarkup, /<a[^>]*aria-label="Search reminders"[^>]*class="m3-icon-button"[^>]*href="\/search"/);
  assert.match(iconMarkup, /<span aria-hidden="true" class="m3-icon-button-content inline-grid place-items-center">search-icon<\/span>/);
  for (const path of actionLinkPaths) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.doesNotMatch(source, /<(?:Link|a)\b[^>]*className="[^"]*m3-(?:icon-)?button/);
  }
});

test("compact primary navigation is limited to primary destinations", () => {
  for (const pathname of ["/", "/people", "/subscriptions", "/tasks", "/holidays"]) {
    assert.equal(shouldShowBottomNavigation(pathname), true, `${pathname} is a primary destination`);
  }
  for (const pathname of ["/people/new", "/people/abc", "/people/abc/edit", "/search", "/settings", "/notifications"]) {
    assert.equal(shouldShowBottomNavigation(pathname), false, `${pathname} is a subsequent page`);
  }
  assert.match(appShellSource, /const showBottomNavigation = shouldShowBottomNavigation\(pathname\)/);
  assert.match(navigationSource, /href: '\/holidays', label: 'Holidays', icon: 'event'/);
  assert.match(appShellSource, /data-bottom-navigation=\{showBottomNavigation \? 'shown' : 'hidden'\}/);
  assert.match(appShellSource, /\{showBottomNavigation && \(/);
  assert.match(appearanceCss, /\.m3-shell\[data-bottom-navigation="hidden"\] \.m3-content\s*\{\s*padding-bottom:\s*var\(--m3-space-8\);\s*\}/);
});

test("back navigation uses the shared M3 text button and a 48px target", () => {
  const markup = renderToStaticMarkup(createElement(M3BackLink, { href: "/people" }, "Back to People"));
  const routeErrorMarkup = renderToStaticMarkup(createElement(RouteLoadError, { title: "Could not load", backHref: "/tasks" }));
  const backLinkSource = readFileSync(new URL("../src/components/ui/M3BackLink.tsx", import.meta.url), "utf8");
  const routes = [
    "../src/app/people/new/page.tsx",
    "../src/app/people/[id]/edit/page.tsx",
    "../src/app/people/[id]/PersonDetailClient.tsx",
    "../src/app/subscriptions/new/page.tsx",
    "../src/app/subscriptions/[id]/edit/page.tsx",
    "../src/app/subscriptions/[id]/SubscriptionDetailClient.tsx",
    "../src/app/tasks/new/page.tsx",
    "../src/app/tasks/[id]/edit/page.tsx",
    "../src/app/tasks/[id]/TaskDetailClient.tsx",
    "../src/app/holidays/new/page.tsx",
    "../src/app/holidays/[id]/edit/page.tsx",
    "../src/components/ui/RouteLoadError.tsx",
  ].map((path) => readFileSync(new URL(path, import.meta.url), "utf8"));

  assert.match(markup, /<a[^>]*data-size="s"[^>]*class="m3-button m3-button-text"[^>]*href="\/people"/);
  assert.match(markup, /Back to People/);
  assert.match(markup, /aria-hidden="true"/);
  assert.match(routeErrorMarkup, /href="\/tasks"/);
  assert.match(routeErrorMarkup, />Back<\/a>/);
  assert.match(backLinkSource, /<M3ButtonLink[\s\S]*?variant="text"[\s\S]*?leadingIcon=/);
  assert.match(appearanceCss, /--m3-target-min:\s*3rem/);
  assert.match(appearanceCss, /--m3-button-height-s:\s*2\.5rem/);
  assert.match(appearanceCss, /--m3-button-target-inset-s:\s*0\.25rem/);
  assert.match(appearanceCss, /\.m3-button\[data-size="s"\]::before\s*\{\s*inset-block:\s*calc\(-1 \* var\(--m3-button-target-inset-s\)\)/);
  for (const source of routes) assert.match(source, /<M3BackLink/);
  for (const source of routes) assert.doesNotMatch(source, /className="m3-button m3-button-text"/);
});

test("frequent reminder icon actions use the shared M3 icon button API", () => {
  const upcoming = readFileSync(new URL("../src/components/UpcomingPanel.tsx", import.meta.url), "utf8");
  const selectedDay = readFileSync(new URL("../src/components/SelectedDayPanel.tsx", import.meta.url), "utf8");
  const taskList = readFileSync(new URL("../src/components/tasks/TasksTable.tsx", import.meta.url), "utf8");
  const snackbar = readFileSync(new URL("../src/components/ui/M3Snackbar.tsx", import.meta.url), "utf8");
  const appShell = readFileSync(new URL("../src/components/AppShell.tsx", import.meta.url), "utf8");

  assert.match(upcoming, /<M3IconButton[\s\S]*?onClick=\{\(\) => onMarkDone\([\s\S]*?aria-label=\{`Mark \$\{occurrence\.item\.name\} done`\}/);
  assert.match(upcoming, /<M3IconButton[\s\S]*?onClick=\{\(\) => handleSnooze\([\s\S]*?aria-label=\{`Snooze \$\{occurrence\.item\.name\}/);
  assert.match(selectedDay, /<M3IconButton[\s\S]*?onClick=\{\(\) => onMarkDone\([\s\S]*?aria-label=\{`Mark \$\{occurrence\.item\.name\} done`\}/);
  assert.match(taskList, /<M3IconButton[\s\S]*?variant="outlined"[\s\S]*?aria-label=\{`Mark \$\{item\.name\} complete`\}/);
  assert.match(snackbar, /<M3IconButton[\s\S]*?className="m3-snackbar-dismiss"[\s\S]*?aria-label="Dismiss message"/);
  assert.match(appShell, /<M3IconButton[\s\S]*?ref=\{menuButtonRef\}[\s\S]*?aria-label="More navigation options"[\s\S]*?aria-haspopup="menu"[\s\S]*?aria-expanded=\{menuOpen\}[\s\S]*?aria-controls=\{menuOpen \? 'app-overflow-menu' : undefined\}/);
  assert.match(appShell, /\{menuOpen && \([\s\S]*?<nav[\s\S]*?id="app-overflow-menu"[\s\S]*?role="menu"/);
});

test("Settings actions use the shared M3 button API", () => {
  assert.match(settingsSource, /import \{ M3Button \} from '@\/components\/ui\/Button'/);
  assert.match(settingsSource, /<M3Button/);
  assert.doesNotMatch(settingsSource, /<button\b|<\/button>/);
});

test("Templates actions use shared M3 buttons while keeping specialized controls native", () => {
  assert.match(templatesSource, /import \{ M3Button, M3IconButton \} from '@\/components\/ui\/Button'/);
  assert.match(templatesSource, /<M3IconButton[\s\S]*?aria-label=\{`Delete \$\{t\.name\} template`\}/);
  assert.match(templatesSource, /variant="tonal"[\s\S]*?aria-label=\{`Use \$\{t\.name\} template`\}/);
  assert.match(templatesSource, /variant="danger"[\s\S]*?Delete template/);
  assert.doesNotMatch(templatesSource, /<button\b/);
});

test("login and reminder create actions use shared M3 buttons", () => {
  assert.match(loginSource, /import \{ M3Button, M3IconButton \} from '@\/components\/ui\/Button'/);
  assert.match(loginSource, /<M3Button type="submit" disabled=\{loading\}/);
  assert.match(loginSource, /variant="outlined" onClick=\{handleGoogleLogin\}/);
  assert.match(loginSource, /variant="tonal" onClick=\{handleMagicLink\}/);
  assert.match(personCreateSource, /<M3Button[\s\S]*?type="submit"[\s\S]*?>[\s\S]*?Add Person/);
  assert.match(subscriptionCreateSource, /<M3Button type="submit" disabled=\{loading\}[\s\S]*?Add Subscription/);
  assert.match(taskCreateSource, /<M3Button type="submit" disabled=\{loading\}[\s\S]*?Add Task/);
  for (const page of [taskCreateSource, taskEditSource]) {
    assert.match(page, /<M3IconChoiceGroup[\s\S]*?legend="Icon"[\s\S]*?name="task-icon"/);
    assert.doesNotMatch(page, /aria-pressed=\{iconKey === key\}/);
  }
});

test("task icon choice is one labeled native radio group with single selection", () => {
  const markup = renderToStaticMarkup(createElement(M3IconChoiceGroup, {
    legend: "Icon",
    name: "task-icon",
    value: "trash",
    options: [
      { value: "trash", label: "Trash", icon: "delete" },
      { value: "calendar", label: "Calendar", icon: "calendar_month" },
    ],
    onChange: () => {},
  }));

  assert.match(markup, /<fieldset class="m3-icon-choice-group"><legend class="m3-icon-choice-legend">Icon<\/legend>/);
  assert.equal((markup.match(/type="radio"/g) ?? []).length, 2);
  assert.equal((markup.match(/name="task-icon"/g) ?? []).length, 2);
  assert.equal((markup.match(/checked=""/g) ?? []).length, 1);
  assert.match(markup, /aria-hidden="true"/);
  assert.doesNotMatch(markup, /aria-pressed/);
});

test("system, notifications, and holiday actions use shared M3 buttons", () => {
  assert.match(appErrorSource, /<M3Button[\s\S]*?onClick=\{handleRetry\}[\s\S]*?Try again/);
  assert.doesNotMatch(appErrorSource, /<button\b/);
  assert.match(notificationsSource, /<M3Button[^>]*variant="text"[^>]*onClick=\{markAllRead\}/);
  assert.match(notificationsSource, /<M3ListItemButton[\s\S]*?aria-label=\{`Mark \$\{notification\.title\} as read`\}/);
  assert.doesNotMatch(notificationsSource, /<button\b/);
  assert.doesNotMatch(holidaysSource, /<button\b/);
  assert.match(holidaysSource, /<M3SelectableCardButton[\s\S]*?selected=\{active\}/);
  assert.match(holidaysSource, /from '@\/components\/ui\/List'/);
  assert.doesNotMatch(holidaysSource, /disabled:opacity-60/);
  assert.match(appearanceCss, /\.m3-selectable-card:disabled[\s\S]*?--m3-opacity-disabled-outline[\s\S]*?--m3-opacity-disabled-content/);
  assert.match(holidaysSource, /<M3Button[^>]*variant="outlined"[^>]*onClick=\{\(\) => void loadSubscribed\(\)\}/);
  assert.doesNotMatch(newHolidaySource, /<button\b/);
  assert.match(newHolidaySource, /<M3Button[^>]*type="submit"[^>]*disabled=\{loading\}/);
});

test("task create and edit timezone helpers use the same body-small type role", () => {
  assert.match(taskNewSource, /className="m3-type-body-small mt-2 text-on-surface-variant"/);
  assert.match(taskEditSource, /className="m3-type-body-small mt-2 text-on-surface-variant"/);
});

test("desktop notifications navigation retains an accessible name when its label is visually hidden", () => {
  assert.match(appShellSource, /className="m3-nav-link" href="\/notifications" aria-label="Notifications"/);
});

test("calendar period navigation uses accessible shared M3 icon buttons", () => {
  const calendarSource = readFileSync(new URL("../src/components/Calendar.tsx", import.meta.url), "utf8");
  assert.match(calendarSource, /<M3IconButton onClick=\{\(\) => navigate\(-1\)\} aria-label=\{view === 'week' \? 'Previous week' : 'Previous month'\}/);
  assert.match(calendarSource, /<M3IconButton onClick=\{\(\) => navigate\(1\)\} aria-label=\{view === 'week' \? 'Next week' : 'Next month'\}/);
});

test("person, subscription, and task edit forms use the shared M3 submit button", () => {
  for (const route of ["people", "subscriptions", "tasks"]) {
    const source = readFileSync(new URL(`../src/app/${route}/[id]/edit/page.tsx`, import.meta.url), "utf8");
    assert.match(source, /<M3Button type="submit" disabled=\{loading\}/);
    assert.match(source, /import \{ M3Button \} from '@\/components\/ui\/Button'/);
  }
});

test("dashboard calendar only sticks when the viewport has enough height", () => {
  assert.match(appearanceCss, /@media \(min-height: 700px\)\s*\{\s*@container app-content \(min-width: 64rem\)\s*\{\s*\.m3-dashboard-calendar\s*\{\s*position: sticky;\s*top: 6rem;/);
  const containerColumns = appearanceCss.match(/@container app-content \(min-width: 64rem\)\s*\{([^}]*(?:\}[^}]*)?)\}/)?.[1] ?? "";
  assert.doesNotMatch(containerColumns, /\.m3-dashboard-calendar\s*\{\s*position: sticky/);
});

test("floating surfaces use centralized M3 elevation roles", () => {
  assert.match(appearanceCss, /\.m3-overflow-menu\s*\{[^}]*box-shadow:\s*var\(--m3-elevation-3\)/);
  assert.match(appearanceCss, /\.rm-surface-elevated\s*\{[^}]*box-shadow:\s*var\(--m3-elevation-2\)/);
  assert.match(appearanceCss, /\.m3-dialog\s*\{[^}]*box-shadow:\s*var\(--m3-elevation-5\)/);
  assert.match(appearanceCss, /\.m3-snackbar\s*\{[^}]*box-shadow:\s*var\(--m3-elevation-3\)/);
  assert.match(appearanceCss, /\.m3-stat-card:hover\s*\{[^}]*box-shadow:\s*var\(--m3-elevation-2\)/);
  assert.doesNotMatch(appearanceCss, /\.m3-button:hover\s*\{[^}]*box-shadow:/);
});

test("M3 Expressive buttons morph to size-specific pressed corners and invert toggle shapes", () => {
  for (const [size, radius] of [["xs", "0.5rem"], ["s", "0.5rem"], ["m", "0.75rem"], ["l", "1rem"], ["xl", "1rem"]]) {
    assert.match(appearanceCss, new RegExp(`--m3-button-pressed-radius-${size}:\\s*${radius.replace(".", "\\.")}`));
    assert.match(appearanceCss, new RegExp(`\\.m3-button\\[data-size="${size}"\\]\\s*\\{\\s*--m3-button-pressed-radius:\\s*var\\(--m3-button-pressed-radius-${size}\\)`));
  }
  assert.match(appearanceCss, /\.m3-button\[data-shape="round"\]\[data-toggle="true"\]\[aria-pressed="true"\]\s*\{\s*border-radius:\s*var\(--m3-button-spring-radius,\s*var\(--m3-button-square-radius/);
  assert.match(appearanceCss, /\.m3-button\[data-shape="square"\]\[data-toggle="true"\]\[aria-pressed="true"\]\s*\{\s*border-radius:\s*var\(--m3-button-spring-radius,\s*var\(--m3-button-round-radius\)/);
  assert.match(appearanceCss, /\.m3-button\[data-size\]:active:not\(:disabled\)\s*\{\s*border-radius:\s*var\(--m3-button-spring-radius,\s*var\(--m3-button-pressed-radius/);
  assert.match(appearanceCss, /\.m3-icon-button\[data-shape='round'\]\[aria-pressed='true'\]\s*\{\s*--m3-icon-button-shape:\s*var\(--m3-icon-button-square-shape\)/);
  assert.match(appearanceCss, /\.m3-icon-button\[data-shape='square'\]\[aria-pressed='true'\]\s*\{\s*--m3-icon-button-shape:\s*50%/);
  assert.match(appearanceCss, /\.m3-icon-button\[data-size\]:active:not\(:disabled\)\s*\{\s*--m3-icon-button-shape:\s*var\(--m3-icon-button-pressed-shape\)/);
});

test("M3 Expressive button square and selected shapes use the official size tokens", () => {
  const corners = {
    xs: "medium",
    s: "medium",
    m: "large",
    l: "extra-large",
    xl: "extra-large",
  };
  const rules = [
    ...appearanceCss.matchAll(/\.m3-button\[data-size="(xs|s|m|l|xl)"\]\s*\{\s*--m3-button-square-radius:\s*var\(--m3-shape-corner-([a-z-]+)\);\s*\}/g),
  ];
  assert.deepEqual(Object.fromEntries(rules.map(([, size, corner]) => [size, corner])), corners);
  assert.match(buttonSource, /const corner = \{ xs: 'medium', s: 'medium', m: 'large', l: 'extra-large', xl: 'extra-large' \}\[size\] \?\? 'medium'/);
});

test("M3 Expressive button sizes use the complete generated typography roles", () => {
  const roles = {
    xs: "label-large",
    s: "label-large",
    m: "title-medium",
    l: "headline-small",
    xl: "headline-large",
  };
  const properties = [
    ["size", "size"],
    ["weight", "weight"],
    ["line-height", "line-height"],
    ["tracking", "tracking"],
  ];
  const baseButtonRule = appearanceCss.match(/\.m3-button\s*\{([^}]*)\}/)?.[1] ?? "";
  assert.match(baseButtonRule, /font-size:\s*var\(--m3-button-type-size\)/);
  assert.match(baseButtonRule, /font-weight:\s*var\(--m3-button-type-weight\)/);
  assert.match(baseButtonRule, /line-height:\s*var\(--m3-button-type-line-height\)/);
  assert.match(baseButtonRule, /letter-spacing:\s*var\(--m3-button-type-tracking\)/);

  for (const [buttonSize, role] of Object.entries(roles)) {
    const selector = new RegExp(`\\.m3-button\\[data-size="${buttonSize}"\\]\\s*\\{([^}]*)\\}`, "g");
    const rule = [...appearanceCss.matchAll(selector)].map((match) => match[1]).find((body) => body.includes("--m3-button-type-size:")) ?? "";
    assert.ok(rule, `missing typography rule for ${buttonSize}`);
    for (const [property, tokenProperty] of properties) {
      assert.match(rule, new RegExp(`--m3-button-type-${property}:\\s*var\\(--m3-type-${role}-${tokenProperty}\\)`));
    }
  }
});

test("connected M3 button groups keep width stable and round only the outer ends", () => {
  assert.match(appearanceCss, /\.m3-button-group-connected > \.m3-button-group-option\s*\{\s*flex-grow:\s*1;\s*border-radius:\s*var\(--m3-shape-corner-small\)/);
  assert.match(appearanceCss, /\.m3-button-group-connected > \.m3-button-group-option:first-child\s*\{\s*border-start-start-radius:\s*var\(--m3-shape-corner-full\);\s*border-end-start-radius:\s*var\(--m3-shape-corner-full\)/);
  assert.match(appearanceCss, /\.m3-button-group-connected > \.m3-button-group-option:last-child\s*\{\s*border-start-end-radius:\s*var\(--m3-shape-corner-full\);\s*border-end-end-radius:\s*var\(--m3-shape-corner-full\)/);
  assert.match(appearanceCss, /\.m3-button-group-connected > \.m3-button-group-option-selected\s*\{\s*border-radius:\s*var\(--m3-shape-corner-full\)/);
});

test("disabled M3 buttons separate container, content, and outline opacity", () => {
  assert.match(appearanceCss, /--m3-opacity-disabled-container:\s*12%/);
  assert.match(appearanceCss, /--m3-opacity-disabled-content:\s*38%/);
  assert.match(appearanceCss, /--m3-opacity-disabled-outline:\s*12%/);
  const buttonDisabledRules = appearanceCss.match(/\.m3-button:disabled,[\s\S]*?\.m3-field\s*\{/i)?.[0] ?? "";
  assert.match(buttonDisabledRules, /color:\s*color-mix\(in srgb, var\(--m3-on-surface\) var\(--m3-opacity-disabled-content\), transparent\)/);
  assert.match(buttonDisabledRules, /\.m3-button:disabled:not\(\.m3-button-outlined\):not\(\.m3-button-text\)[\s\S]*?background-color:\s*color-mix\(in srgb, var\(--m3-on-surface\) var\(--m3-opacity-disabled-container\), var\(--m3-surface\)\)/);
  assert.match(buttonDisabledRules, /\.m3-button-outlined:disabled[\s\S]*?border-color:\s*color-mix\(in srgb, var\(--m3-on-surface\) var\(--m3-opacity-disabled-outline\), transparent\)/);
  assert.doesNotMatch(buttonDisabledRules, /opacity:\s*var\(--m3-opacity-disabled\)/);
  assert.match(appearanceCss, /\.m3-button-group-option:disabled\s*\{\s*cursor:\s*not-allowed;\s*border-color:\s*color-mix\(in srgb, var\(--m3-on-surface\) var\(--m3-opacity-disabled-outline\), transparent\);\s*background:\s*transparent;\s*color:\s*color-mix\(in srgb, var\(--m3-on-surface\) var\(--m3-opacity-disabled-content\), transparent\)/);
  assert.match(appearanceCss, /\.m3-button-group-option-selected:disabled\s*\{\s*border-color:[^;]+;\s*background:\s*color-mix\(in srgb, var\(--m3-on-surface\) var\(--m3-opacity-disabled-container\), var\(--m3-surface\)\)/);
});

test("Tailwind corner-size utilities resolve to the shared M3 shape scale", () => {
  assert.match(appearanceCss, /--radius-(?:xl|2xl|3xl): var\(--m3-shape-corner-extra-large\)/);
  assert.match(appearanceCss, /--radius-full: var\(--m3-shape-corner-full\)/);
});

test("primary mobile result lists adopt the reusable Material list-item link", () => {
  const routePaths = [
    "../src/components/people/PeopleTable.tsx",
    "../src/components/subscriptions/SubscriptionsTable.tsx",
    "../src/app/search/page.tsx",
    "../src/app/notifications/NotificationsClient.tsx",
  ];
  const routeSources = routePaths.map((path) => readFileSync(new URL(path, import.meta.url), "utf8"));

  assert.ok(routeSources.every((source) => source.includes("M3ListItemLink")));
  assert.ok(routeSources.every((source) => source.includes('variant="card"')));
});

test("expanded detail routes expose a searchable selected master list", () => {
  const markup = renderToStaticMarkup(createElement(M3MasterDetail, {
    category: "person",
    items: [
      { id: "person-1", name: "Ari", category: "person" },
      { id: "person-2", name: "Noa", category: "person" },
    ],
    selectedId: "person-2",
  }, createElement("h1", null, "Noa details")));

  assert.match(markup, /aria-label="People list"/);
  assert.match(markup, /<label[^>]*for="master-detail-search-person"[^>]*>Search people/);
  assert.match(markup, /<input(?=[^>]*id="master-detail-search-person")(?=[^>]*type="search")[^>]*>/);
  assert.match(markup, /href="\/people\/person-2"/);
  assert.match(markup, /aria-current="page"/);
  assert.match(markup, /Noa details/);
  assert.match(markup, /role="status" aria-live="polite" aria-atomic="true">2 people available<\/p>/);
  assert.match(masterDetailSource, /query\.trim\(\)[\s\S]*?\$\{resultCountLabel\} found/);
  assert.match(appearanceCss, /\.m3-master-detail-items\s*\{[^}]*overflow-y:\s*auto/);
  assert.match(appearanceCss, /@container app-content \(min-width: 64rem\)\s*\{[\s\S]*?\.m3-master-detail\s*\{\s*display:\s*grid/);
});

test("foldable two-segment detail layout accounts for the navigation rail and hinge", () => {
  const foldableRules = appearanceCss.match(/@media \(horizontal-viewport-segments: 2\) and \(min-width: 60rem\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";

  assert.match(foldableRules, /\.m3-content\s*\{[^}]*width:\s*100%;[^}]*max-width:\s*none;/);
  assert.match(foldableRules, /env\(viewport-segment-width 0 0\) - var\(--m3-nav-width, 5\.5rem\) - var\(--m3-content-padding-inline\)/);
  assert.match(foldableRules, /env\(viewport-segment-width 1 0\) - var\(--m3-content-padding-inline\)/);
  assert.match(foldableRules, /env\(viewport-segment-left 1 0\) - env\(viewport-segment-left 0 0\) - env\(viewport-segment-width 0 0\)/);
  assert.match(foldableRules, /\.m3-master-detail-back\s*\{\s*display:\s*none/);
});

test("push permission is opt-in and token failure does not clear service workers", () => {
  assert.equal(settingsSource.match(/Notification\.requestPermission\(\)/g)?.length, 1);
  assert.match(settingsSource, /onClick=\{enablePushNotifications\}/);
  assert.match(settingsSource, /role="status"[\s\S]*?Notifications are blocked in browser settings/);
  assert.doesNotMatch(settingsSource, /registerPush\(\)/);
  assert.doesNotMatch(firebaseClientSource, /Notification\.requestPermission\(\)|getRegistrations\(\)|\.unregister\(\)|deleteToken/);
});
