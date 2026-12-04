import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  getMotionCssTokens,
  getSpringEasingSamples,
  MOTION_SPRINGS,
} from "../src/lib/design/motion.ts";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");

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
