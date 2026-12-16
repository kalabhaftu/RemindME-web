import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("person birthdate pickers expose direct year selection in create and edit", () => {
  const createPage = read("../src/app/people/new/page.tsx");
  const editPage = read("../src/app/people/[id]/edit/page.tsx");
  const dateTimeField = read("../src/components/ui/M3DateTimeField.tsx");
  const dateField = read("../src/components/ui/M3DateField.tsx");
  const datepickerConfig = read("../node_modules/material/dist/components/datepicker/config.js");
  const materialDatepicker = read("../node_modules/material/dist/components/datepicker/render.js");
  const materialDatepickerElement = read("../node_modules/material/dist/elements/datepicker.js");
  const datepickerSurface = read("../node_modules/material/dist/components/datepicker/surface.js");

  assert.match(createPage, /<M3DateTimeField[^>]*id="person-birthdate"[^>]*dateVariant="modal"/);
  assert.match(editPage, /<M3DateTimeField[^>]*id="person-birthdate"[^>]*dateVariant="modal"/);
  assert.match(createPage, /onChange=\{value => \{ setBirthdate\(value\)/);
  assert.match(editPage, /onChange=\{value => \{ setBirthdate\(value\); if \(isCompleteLocalDateTime\(value\)\) setBirthdateFieldError\(''\) \}\}/);
  assert.match(editPage, /person_details:\s*\{\s*birthdate,/);
  assert.match(dateTimeField, /variant=\{dateVariant\}/);
  assert.match(dateTimeField, /const parts = splitLocalDateTime\(value\)/);
  assert.match(dateTimeField, /onChange\(joinLocalDateTime\(date, parts\.time\)\)/);
  assert.match(dateTimeField, /onChange\(joinLocalDateTime\(parts\.date, time\)\)/);
  assert.doesNotMatch(dateTimeField, /partsRef|previousValue/);
  assert.match(dateField, /const pickerVariant = variant \?\? \(compactViewport \? 'modal' : 'docked'\)/);
  assert.match(dateField, /onChange=\{\(event\) => onChange\(event\.detail\.value\)\}/);
  assert.match(materialDatepickerElement, /return \{ value: toValue\(value, rangeEndDate\), date \}/);
  assert.doesNotMatch(dateField, /closeOnSelect/);
  assert.match(datepickerConfig, /closeOnSelect: false/);
  assert.match(materialDatepicker, /footer\.append\(button\("cancel", "Cancel", "cancel"\), confirm\)/);
  assert.match(datepickerSurface, /if \(\(!modal \|\| accept\) && whole\)\s*commitDraft\(\)/);
  assert.match(datepickerSurface, /if \(action === "cancel"\)\s*close\(\);\s*else if \(action === "confirm"\)\s*\{\s*if \(validateEntries\(\)\)\s*\{\s*commitDraft\(\);\s*close\(\);/);
  assert.match(materialDatepicker, /if \(modal\) \{[\s\S]*menuButton\("year-menu"/);
  assert.match(materialDatepicker, /data-year/);
});

test("required date-time groups propagate required state to both Material pickers", () => {
  const dateTimeField = read("../src/components/ui/M3DateTimeField.tsx");
  const timeField = read("../src/components/ui/M3TimeField.tsx");
  const timepickerTypes = read("../node_modules/material/dist/elements/index.d.ts");

  assert.match(dateTimeField, /<M3DateField[^>]*required=\{required\}/);
  assert.match(dateTimeField, /<M3TimeField[^>]*required=\{required\}/);
  assert.match(timeField, /required=\{required\}/g);
  assert.match(timepickerTypes, /required:\s*\{\s*type:\s*"boolean"/);
});
