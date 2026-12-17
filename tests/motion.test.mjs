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
const expressiveShape = readFileSync(new URL("../src/components/ui/ExpressiveShape.tsx", import.meta.url), "utf8");
const buttonSource = readFileSync(new URL("../src/components/ui/Button.tsx", import.meta.url), "utf8");
const fabMenuSource = readFileSync(new URL("../src/components/ui/M3FabMenu.tsx", import.meta.url), "utf8");
const fabMenuCss = readFileSync(new URL("../src/components/ui/M3FabMenu.module.css", import.meta.url), "utf8");
const splitButtonSource = readFileSync(new URL("../src/components/ui/SplitButton.tsx", import.meta.url), "utf8");
const splitButtonCss = readFileSync(new URL("../src/components/ui/SplitButton.module.css", import.meta.url), "utf8");
const interactiveSpringSource = readFileSync(new URL("../src/components/ui/useInteractiveSpringValue.ts", import.meta.url), "utf8");
const buttonLinkSource = readFileSync(new URL("../src/components/ui/M3ButtonLink.tsx", import.meta.url), "utf8");
const disclosureSource = readFileSync(new URL("../src/components/ui/M3Disclosure.tsx", import.meta.url), "utf8");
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

test("expressive shapes use the interactive spring and honor motion preferences", () => {
  assert.match(expressiveShape, /new PhysicsSpring\(initial, getDefaultSpatialSpring\(scheme\)\)/);
  assert.match(expressiveShape, /spring\.retarget\(target\)/);
  assert.match(expressiveShape, /if \(reduced\)[\s\S]*?spring\.finish\(\)/);
  assert.match(expressiveShape, /useMotionPreference\(\)/);
});

test("M3 buttons and both icon-button layers use spring-driven shape radii", () => {
  assert.equal((buttonSource.match(/useInteractiveSpringValue\(/g) ?? []).length, 2);
  assert.match(buttonSource, /variable: '--m3-button-press-scale'[\s\S]*?targetValue: buttonPressScale/);
  assert.match(buttonSource, /variable: '--m3-icon-button-press-scale'[\s\S]*?targetValue: iconButtonPressScale/);
  assert.match(buttonSource, /useButtonShapeSpring\(elementRef, 'button', scheme, reduced\)/);
  assert.match(buttonSource, /useButtonShapeSpring\(elementRef, 'icon-button', scheme, reduced\)/);
  assert.match(buttonSource, /spring\.retarget\(\[buttonTargetRadius\(element, kind\)\]\)/);
  assert.match(buttonSource, /element\.offsetWidth/);
  assert.match(buttonSource, /element\.offsetHeight/);
  assert.match(buttonSource, /element\.addEventListener\('pointerdown', scheduleOnPointerDown\)/);
  assert.match(buttonSource, /activePointerId !== event\.pointerId/);
  assert.match(buttonSource, /document\.addEventListener\('pointerup', scheduleOnPointerEnd\)/);
  assert.match(buttonSource, /document\.addEventListener\('pointercancel', scheduleOnPointerEnd\)/);
  assert.match(css, /border-radius:\s*var\(--m3-button-spring-radius,/);
  assert.match(css, /border-radius:\s*var\(--m3-icon-button-spring-radius,/);
  assert.match(css, /transform:\s*scale\(var\(--m3-button-press-scale, 1\)\)/);
  assert.match(css, /transform:\s*scale\(var\(--m3-icon-button-press-scale, 1\)\)/);
  assert.doesNotMatch(css, /\.m3-button:active\s*\{[^}]*transform:/);
  assert.doesNotMatch(css, /\.m3-icon-button:active(?:[^\{]*)\{[^}]*transform:/);
  assert.doesNotMatch(css.match(/\.m3-button\s*\{([\s\S]*?)\n\}/)?.[1] ?? '', /border-radius\s+var\(/);
});

test("FAB hover and expanded shape morphs retarget an interactive spring", () => {
  assert.match(fabMenuSource, /useInteractiveSpringValue\(/);
  assert.match(fabMenuSource, /element\.getAttribute\('aria-expanded'\) === 'true' \|\| isHovered/);
  assert.match(fabMenuCss, /border-radius:\s*var\(--m3-fab-trigger-spring-radius,/);
  assert.doesNotMatch(fabMenuCss.match(/\.trigger\s*\{([\s\S]*?)\n\}/)?.[1] ?? '', /border-radius\s+var\(/);
  assert.match(interactiveSpringSource, /new PhysicsSpring\(/);
  assert.match(interactiveSpringSource, /spring\.retarget\(\[targetValueRef\.current\(element\)\]\)/);
  assert.match(interactiveSpringSource, /spring\.advance\(deltaSeconds\)/);
  assert.match(interactiveSpringSource, /spring\.finish\(\)/);
  assert.match(interactiveSpringSource, /preferences\.reduced/);
});

test("split-button menu trigger uses the reusable retargetable spring value", () => {
  assert.equal((splitButtonSource.match(/useInteractiveSpringValue\(/g) ?? []).length, 2);
  assert.match(splitButtonSource, /element\.getAttribute\('aria-expanded'\) === 'true'/);
  assert.match(splitButtonSource, /variable: '--m3-split-trigger-rotation'[\s\S]*?unit: 'deg'/);
  assert.match(splitButtonCss, /border-start-start-radius:\s*var\(--m3-split-trigger-leading-radius,/);
  assert.match(splitButtonCss, /transform:\s*rotate\(var\(--m3-split-trigger-rotation,/);
  assert.doesNotMatch(splitButtonCss.match(/\.root \.menuTrigger\s*\{([\s\S]*?)\n\}/)?.[1] ?? '', /border-radius\s+var\(/);
});

test("disclosure chevrons retarget from native details state and honor motion preferences", () => {
  assert.match(disclosureSource, /useInteractiveSpringValue\(/);
  assert.match(disclosureSource, /variable: '--m3-disclosure-chevron-rotation'/);
  assert.match(disclosureSource, /initialValue: \(element\) => element\.open \? 180 : 0/);
  assert.match(disclosureSource, /targetValue: \(element\) => element\.open \? 180 : 0/);
  assert.match(disclosureSource, /observeAttributes: \['open'\]/);
  assert.match(css, /transform:\s*rotate\(var\(--m3-disclosure-chevron-rotation,\s*0deg\)\)/);
  assert.doesNotMatch(css.match(/\.m3-disclosure-chevron\s*\{([\s\S]*?)\n\}/)?.[1] ?? '', /transition:\s*transform/);
});

test("dashboard metric cards use a reduced-motion-aware spring for hover lift", () => {
  assert.match(dashboardSource, /function DashboardStatLink/);
  assert.match(dashboardSource, /useInteractiveSpringValue\(/);
  assert.match(dashboardSource, /variable: '--m3-stat-card-lift'/);
  assert.match(dashboardSource, /targetValue: \(element\) => element\.matches\(':hover'\) \? -2 : 0/);
  assert.match(css, /transform:\s*translateY\(var\(--m3-stat-card-lift, 0px\)\)/);
  assert.doesNotMatch(css.match(/\.m3-stat-card\s*\{([\s\S]*?)\n\}/)?.[1] ?? '', /transition:[^;]*transform/);
});

test("calendar day press scale uses the shared spring and follows native active state", () => {
  assert.match(calendarSource, /function CalendarDayButton/);
  assert.match(calendarSource, /useInteractiveSpringValue\(/);
  assert.match(calendarSource, /variable: '--m3-calendar-day-press-scale'/);
  assert.match(calendarSource, /targetValue: \(element\) => element\.matches\(':active'\) \? 0\.94 : 1/);
  assert.match(calendarSource, /<CalendarDayButton[\s\S]*?onKeyDown=/);
  assert.match(css, /transform:\s*scale\(var\(--m3-calendar-day-press-scale, 1\)\)/);
  assert.doesNotMatch(css.match(/\.m3-calendar-day\s*\{([\s\S]*?)\n\}/)?.[1] ?? '', /transition:[^;]*transform/);
});

test("Appearance choice cards use the shared spring for their pressed scale", () => {
  assert.match(appearanceSource, /function SpringChoiceLabel[\s\S]*?useInteractiveSpringValue\(/);
  assert.match(appearanceSource, /variable: '--m3-appearance-choice-press-scale'/);
  assert.match(appearanceSource, /targetValue: targetChoiceScale/);
  assert.match(appearanceSource, /function targetChoiceScale\(element: HTMLElement\)[\s\S]*?element\.matches\(':active'\) \? 0\.99 : 1/);
  assert.match(appearanceSource, /<SpringChoiceLabel[\s\S]*?m3-choice[\s\S]*?<\/SpringChoiceLabel>/);
  assert.match(appearanceSource, /<SpringChoiceLabel[\s\S]*?m3-palette-choice[\s\S]*?<\/SpringChoiceLabel>/);
  assert.match(css, /\.m3-choice\s*\{[^}]*transform:\s*scale\(var\(--m3-appearance-choice-press-scale, 1\)\)/s);
  assert.match(css, /\.m3-palette-choice\s*\{[^}]*transform:\s*scale\(var\(--m3-appearance-choice-press-scale, 1\)\)/s);
  assert.doesNotMatch(css, /\.m3-choice:active\s*\{[^}]*transform:/);
});

test("button and icon-button links spring their pressed shape without replacing anchor semantics", () => {
  assert.equal((buttonLinkSource.match(/useInteractiveSpringValue\(/g) ?? []).length, 4);
  assert.match(buttonLinkSource, /variable: '--m3-button-press-scale'/);
  assert.match(buttonLinkSource, /variable: '--m3-icon-button-press-scale'/);
  assert.match(buttonLinkSource, /variable: '--m3-button-spring-radius'/);
  assert.match(buttonLinkSource, /variable: '--m3-icon-button-spring-radius'/);
  assert.match(buttonLinkSource, /element\.matches\(':active'\)/);
  assert.match(buttonLinkSource, /<Link[\s\S]*?ref=\{elementRef\}/);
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

test("the in-app reduced motion setting removes staggered animation delays", () => {
  const stylesheet = postcss.parse(css);
  const reducedMotionRule = stylesheet.nodes.find((node) =>
    node.type === "rule" && node.selector.includes('[data-motion="reduced"] *') && node.selector.includes("*::after"),
  );
  const fabMenuCss = readFileSync(new URL("../src/components/ui/M3FabMenu.module.css", import.meta.url), "utf8");
  const animationDelay = reducedMotionRule?.nodes?.find((node) => node.type === "decl" && node.prop === "animation-delay");

  assert.equal(animationDelay?.value, "0ms");
  assert.equal(animationDelay?.important, true);
  assert.doesNotMatch(fabMenuCss, /animation-delay|@keyframes m3-fab-menu-enter/);
  assert.match(interactiveSpringSource, /export function useSpringPresence/);
});

test("FAB and split menus spring through presence while exits are inert", () => {
  for (const source of [fabMenuSource, splitButtonSource]) {
    assert.match(source, /useSpringPresence\(open, menuRef, '--m3-menu-presence-progress'(?:, -1)?\)/);
    assert.match(source, /aria-hidden=\{!open\}/);
    assert.match(source, /inert=\{!open\}/);
    assert.match(source, /data-present=\{menuPresent\}/);
  }
  assert.match(interactiveSpringSource, /spring\.retarget\(\[nextOpen \? 1 : 0\]\)/);
  assert.match(interactiveSpringSource, /--m3-menu-presence-offset/);
  assert.match(interactiveSpringSource, /--m3-menu-presence-scale/);
  assert.match(interactiveSpringSource, /if \(!openRef\.current\) setPresent\(false\)/);
  assert.match(interactiveSpringSource, /if \(preferences\.reduced\)[\s\S]*?spring\.finish\(\)[\s\S]*?setPresent\(nextOpen\)/);
  for (const stylesheet of [fabMenuCss, splitButtonCss]) {
    assert.match(stylesheet, /opacity:\s*var\(--m3-menu-presence-progress/);
    assert.match(stylesheet, /transform: translateY\(var\(--m3-menu-presence-offset/);
    assert.match(stylesheet, /data-present='false'\]\s*\{\s*visibility:\s*hidden/);
  }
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
