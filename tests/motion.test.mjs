import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import postcss from "postcss";
import {
  getMotionCssTokens,
  getSpringSettleDurationMs,
  getSpringEasingSamples,
  MOTION_SPRINGS,
  PhysicsSpring,
} from "../src/lib/design/motion.ts";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const appShellSource = readFileSync(new URL("../src/components/AppShell.tsx", import.meta.url), "utf8");
const loginSource = readFileSync(new URL("../src/app/login/page.tsx", import.meta.url), "utf8");
const settingsSource = readFileSync(new URL("../src/app/settings/page.tsx", import.meta.url), "utf8");
const dashboardSource = readFileSync(new URL("../src/app/DashboardClient.tsx", import.meta.url), "utf8");
const calendarSource = readFileSync(new URL("../src/components/Calendar.tsx", import.meta.url), "utf8");
const appearanceSource = readFileSync(new URL("../src/app/settings/appearance/page.tsx", import.meta.url), "utf8");

test("spring parameters match the pinned Material 3 token source", () => {
  const expected = {
    expressive: {
      fast: { spatial: [0.6, 800], effects: [1, 3800] },
      default: { spatial: [0.8, 380], effects: [1, 1600] },
      slow: { spatial: [0.8, 200], effects: [1, 800] },
    },
    standard: {
      fast: { spatial: [0.9, 1400], effects: [1, 3800] },
      default: { spatial: [0.9, 700], effects: [1, 1600] },
      slow: { spatial: [0.9, 300], effects: [1, 800] },
    },
  };

  for (const scheme of ["expressive", "standard"]) {
    for (const speed of ["fast", "default", "slow"]) {
      for (const property of ["spatial", "effects"]) {
        const { dampingRatio, stiffness } = MOTION_SPRINGS[scheme][speed][property];
        assert.deepEqual([dampingRatio, stiffness], expected[scheme][speed][property]);
      }
    }
  }
});

test("spring settle durations preserve fast, default, and slow ordering", () => {
  for (const scheme of ["expressive", "standard"]) {
    for (const property of ["spatial", "effects"]) {
      const durations = ["fast", "default", "slow"].map((speed) =>
        getSpringSettleDurationMs(MOTION_SPRINGS[scheme][speed][property]),
      );
      assert.ok(durations[0] < durations[1] && durations[1] < durations[2], `${scheme} ${property}`);
    }
  }
});

test("motion spring parameters generate the checked-in CSS curves", () => {
  for (const token of getMotionCssTokens()) {
    assert.ok(css.includes(token), `Missing or stale CSS motion token: ${token.slice(0, 72)}`);
  }
});

test("fast, default, and slow motion curves have distinct spring responses", () => {
  for (const scheme of ["expressive", "standard"]) {
    for (const property of ["spatial", "effects"]) {
      const curves = ["fast", "default", "slow"].map((speed) =>
        getSpringEasingSamples(MOTION_SPRINGS[scheme][speed][property]),
      );
      assert.equal(new Set(curves.map((curve) => curve.join(","))).size, 3);
    }
  }
});

test("effects motion is bounded and the expressive and standard effects match", () => {
  for (const speed of ["fast", "default", "slow"]) {
    const expressive = getSpringEasingSamples(MOTION_SPRINGS.expressive[speed].effects);
    const standard = getSpringEasingSamples(MOTION_SPRINGS.standard[speed].effects);
    assert.deepEqual(expressive, standard);
    assert.ok(expressive.every((value) => value >= 0 && value <= 1));
    assert.ok(expressive.every((value, index) => index === 0 || value >= expressive[index - 1]));
  }
});

test("spatial spring curves preserve the published scheme differences", () => {
  for (const speed of ["fast", "default", "slow"]) {
    const expressive = getSpringEasingSamples(MOTION_SPRINGS.expressive[speed].spatial);
    const standard = getSpringEasingSamples(MOTION_SPRINGS.standard[speed].spatial);
    assert.notDeepEqual(expressive, standard);
  }
});

test("physics spring converges to its target and settles at rest", () => {
  const spring = new PhysicsSpring([0], MOTION_SPRINGS.expressive.default.spatial);
  spring.retarget([1]);

  for (let frame = 0; frame < 240 && !spring.isSettled(); frame += 1) spring.advance(1 / 120);

  assert.ok(spring.isSettled());
  spring.finish();
  assert.equal(spring.state.position[0], 1);
  assert.equal(spring.state.velocity[0], 0);
});

test("retargeting preserves the in-flight position and velocity", () => {
  const spring = new PhysicsSpring([0], MOTION_SPRINGS.expressive.default.spatial);
  spring.retarget([1]);
  spring.advance(0.05);
  const position = spring.state.position[0];
  const velocity = spring.state.velocity[0];

  spring.retarget([0]);

  assert.equal(spring.state.position[0], position);
  assert.equal(spring.state.velocity[0], velocity);
  spring.advance(0.001);
  assert.ok(spring.state.position[0] > position, "the retained positive velocity continues through the retarget");

  for (let frame = 0; frame < 360 && !spring.isSettled(); frame += 1) spring.advance(1 / 120);
  assert.ok(spring.isSettled());
  spring.finish();
  assert.equal(spring.state.position[0], 0);
});

test("physics spring accepts an explicit initial velocity", () => {
  const spec = MOTION_SPRINGS.expressive.default.spatial;
  const moving = new PhysicsSpring([0], spec, [4]);
  const resting = new PhysicsSpring([0], spec);
  moving.retarget([1]);
  resting.retarget([1]);
  moving.advance(0.01);
  resting.advance(0.01);

  assert.ok(moving.state.position[0] > resting.state.position[0]);
  assert.ok(moving.state.velocity[0] > resting.state.velocity[0]);
});

test("shared buttons delegate control behavior and motion to md3.io", () => {
  assert.match(loginSource, /from 'material\/react'/);
  assert.match(loginSource, /<Button[\s\S]*?variant="filled"/);
  assert.match(calendarSource, /<ButtonGroup selection="single"/);
});

test("dashboard and route create menus use md3.io menu components", () => {
  assert.match(dashboardSource, /import \{[^}]*FabMenu[^}]*\} from 'material\/react'/);
  assert.match(dashboardSource, /<FabMenu[\s\S]*?<FabMenuItem/);
  assert.match(appShellSource, /import \{ MenuItem, SplitButton \} from 'material\/react'/);
  assert.match(appShellSource, /<SplitButton[\s\S]*?onSelect=/);
});

test("calendar setup uses native disclosure semantics without custom disclosure motion", () => {
  const disclosureBlocks = [...settingsSource.matchAll(/<details\b[\s\S]*?<\/details>/g)].map(([block]) => block);

  assert.equal(disclosureBlocks.length, 2);
  assert.match(disclosureBlocks[0], /<details[^>]*>[\s\S]*?<summary[^>]*>Google Calendar setup<\/summary>/);
  assert.match(disclosureBlocks[1], /<details[^>]*>[\s\S]*?<summary[^>]*>Outlook Calendar setup<\/summary>/);
  assert.doesNotMatch(settingsSource, /M3Disclosure|m3-disclosure/);
  assert.doesNotMatch(css, /m3-disclosure|--m3-disclosure-chevron-rotation/);
});

test("dashboard metric cards delegate surfaces and interaction to md3.io Card", () => {
  assert.match(dashboardSource, /import \{[^}]*Card[^}]*\} from 'material\/react'/);
  assert.match(dashboardSource, /<Card[^>]*variant="filled"[^>]*className=\{styles\.stat\}/);
  assert.match(dashboardSource, /<Link href=\{href\} className=\{styles\.statLink\}/);
  assert.doesNotMatch(dashboardSource, /useInteractiveSpringValue/);
});

test("calendar day actions use md3.io IconButton and preserve keyboard navigation", () => {
  assert.match(calendarSource, /import \{[^}]*IconButton[^}]*\} from 'material\/react'/);
  assert.match(calendarSource, /<IconButton[\s\S]*?data-calendar-date=\{format\(day, 'yyyy-MM-dd'\)\}[\s\S]*?onKeyDown=\{\(event\) => handleGridKeyDown\(event, day\)\}/);
  assert.match(calendarSource, /pendingFocusDateRef\.current = format\(nextDate, 'yyyy-MM-dd'\)/);
  assert.doesNotMatch(calendarSource, /useInteractiveSpringValue/);
});

test("Appearance choices use md3.io Button and Radio components", () => {
  assert.match(appearanceSource, /import \{[^}]*Button[^}]*Radio[^}]*Radios[^}]*\} from 'material\/react'/);
  assert.match(appearanceSource, /<Button[\s\S]*?toggle[\s\S]*?selected=\{selected\}[\s\S]*?onChange=/);
  assert.match(appearanceSource, /<Radios[\s\S]*?<Radio key=\{option\.value\} value=\{option\.value\} label=\{option\.label\}/);
  assert.doesNotMatch(appearanceSource, /useInteractiveSpringValue/);
});

test("active motion selectors do not override supported spring curves", () => {
  const stylesheet = postcss.parse(css);
  const motionProperties = new Set([
    "--m3-motion-fast-effects",
    "--m3-motion-default-effects",
    "--m3-motion-slow-effects",
    "--m3-motion-fast-spatial",
    "--m3-motion-default-spatial",
    "--m3-motion-slow-spatial",
  ]);
  const activeSelectors = [':root[data-motion="standard"]', ':root[data-motion="expressive"],:root[data-motion="system"]'];
  const normalizeSelector = (selector) => selector.replace(/\s+/g, "");
  const unconditionalRules = stylesheet.nodes.filter((node) =>
    node.type === "rule" && activeSelectors.includes(normalizeSelector(node.selector)),
  );

  assert.equal(unconditionalRules.length, activeSelectors.length);
  for (const rule of unconditionalRules) {
    for (const declaration of rule.nodes ?? []) {
      assert.ok(
        !motionProperties.has(declaration.prop),
        `${rule.selector} must not replace the easing chosen by @supports`,
      );
    }
  }

  const supportsLinear = stylesheet.nodes.find((node) =>
    node.type === "atrule" && node.name === "supports" && node.params.includes("transition-timing-function: linear("),
  );
  const fallback = stylesheet.nodes.find((node) =>
    node.type === "atrule" && node.name === "supports" && node.params.startsWith("not "),
  );
  assert.ok(supportsLinear, "supported browsers should receive the spring curves");
  assert.ok(fallback, "unsupported browsers should receive cubic-bezier fallbacks");

  const standardFallback = fallback.nodes?.find((node) => node.type === "rule" && normalizeSelector(node.selector) === activeSelectors[0]);
  const expressiveFallback = fallback.nodes?.find((node) => node.type === "rule" && normalizeSelector(node.selector) === activeSelectors[1]);
  assert.ok(standardFallback?.nodes?.some((node) => node.prop === "--m3-motion-default-spatial" && node.value.includes("cubic-bezier")));
  assert.ok(expressiveFallback?.nodes?.some((node) => node.prop === "--m3-motion-default-spatial" && node.value.includes("cubic-bezier")));
});

test("reduced motion disables global animation delays while menus use md3.io", () => {
  const stylesheet = postcss.parse(css);
  const reducedMotionRule = stylesheet.nodes.find((node) =>
    node.type === "rule" && node.selector.includes('[data-motion="reduced"] *') && node.selector.includes("*::after"),
  );
  const animationDelay = reducedMotionRule?.nodes?.find((node) => node.type === "decl" && node.prop === "animation-delay");

  assert.equal(animationDelay?.value, "0ms");
  assert.equal(animationDelay?.important, true);
  assert.match(dashboardSource, /<FabMenu/);
  assert.match(appShellSource, /<SplitButton/);
});

test("connected button group selection changes shape and color without relayout", () => {
  const stylesheet = postcss.parse(css);
  let option;
  let selected;
  stylesheet.walkRules((rule) => {
    if (!option && rule.selector === ".m3-button-group-option") option = rule;
    if (!selected && rule.selector === ".m3-button-group-option-selected") selected = rule;
  });
  const declarations = (rule) => new Map((rule?.nodes ?? []).filter((node) => node.type === "decl").map(({ prop, value }) => [prop, value]));

  assert.ok(option, "connected button group option styles exist");
  assert.ok(selected, "selected button group styles exist");
  assert.equal(declarations(option).get("flex"), "1 1 0");
  assert.ok(!declarations(option).get("transition")?.includes("flex-grow"), "selection must not animate layout");
  assert.equal(declarations(selected).has("flex-grow"), false, "selection keeps the option's existing width");
  assert.ok(declarations(selected).has("border-radius"), "selection retains the expressive shape state");
  assert.ok(declarations(selected).has("background"), "selection retains the expressive color state");
});
