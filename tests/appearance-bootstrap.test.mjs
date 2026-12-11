import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import {
  APPEARANCE_STORAGE_KEY,
  createMaterialTheme,
  DEFAULT_APPEARANCE,
  LEGACY_APPEARANCE_STORAGE_KEY,
} from "../src/lib/design/theme.ts";

const script = readFileSync(new URL("../public/appearance-bootstrap.js", import.meta.url), "utf8");

function runBootstrap(entries, { blockedStorage = false, systemDark = false } = {}) {
  const stored = new Map(Object.entries(entries));
  const tokens = new Map();
  const root = {
    dataset: {},
    style: { setProperty: (name, value) => tokens.set(name, value) },
    removeAttribute(name) {
      if (name === "data-appearance-pending") delete this.dataset.appearancePending;
    },
  };
  const localStorage = blockedStorage
    ? { getItem() { throw new Error("storage blocked"); }, setItem() { throw new Error("storage blocked"); } }
    : {
        getItem: (key) => stored.get(key) ?? null,
        setItem: (key, value) => stored.set(key, value),
      };
  const context = {
    document: { documentElement: root },
    window: { localStorage, matchMedia: () => ({ matches: systemDark }) },
  };

  vm.runInNewContext(script, context);
  return { root, stored, tokens };
}

test("legacy custom seed is migrated and its full expressive palette is applied synchronously", () => {
  const legacy = {
    ...DEFAULT_APPEARANCE,
    mode: "light",
    seed: "#a34223",
    contrast: "high",
    motion: "full",
  };
  const { root, stored, tokens } = runBootstrap({
    [LEGACY_APPEARANCE_STORAGE_KEY]: JSON.stringify(legacy),
  });
  const migrated = JSON.parse(stored.get(APPEARANCE_STORAGE_KEY));
  const expected = createMaterialTheme("#a34223", false, "medium");

  assert.deepEqual(tokens, new Map(Object.entries(expected)));
  assert.equal(root.dataset.theme, "light");
  assert.equal(root.dataset.contrast, "medium");
  assert.equal(root.dataset.motion, "expressive");
  assert.equal(root.dataset.appearancePending, undefined);
  assert.deepEqual(migrated, { ...DEFAULT_APPEARANCE, ...legacy, contrast: "medium", motion: "expressive", themeTokens: expected, themeIsDark: false });
});

test("system appearance replaces a cached palette when the device mode changed", () => {
  const system = { ...DEFAULT_APPEARANCE, seed: "#006a7a", mode: "system" };
  const staleTokens = createMaterialTheme(system.seed, false, system.contrast);
  const { root, stored, tokens } = runBootstrap({
    [APPEARANCE_STORAGE_KEY]: JSON.stringify({ ...system, themeTokens: staleTokens, themeIsDark: false }),
  }, { systemDark: true });
  const refreshed = JSON.parse(stored.get(APPEARANCE_STORAGE_KEY));
  const expected = createMaterialTheme(system.seed, true, system.contrast);

  assert.deepEqual(tokens, new Map(Object.entries(expected)));
  assert.deepEqual(refreshed.themeTokens, expected);
  assert.equal(refreshed.themeIsDark, true);
  assert.equal(root.dataset.theme, "dark");
});

test("AMOLED bootstrap refreshes cached near-black surfaces to pure black", () => {
  const appearance = { ...DEFAULT_APPEARANCE, mode: "amoled" };
  const staleTokens = createMaterialTheme(appearance.seed, true, appearance.contrast, true);
  for (const role of ["surface-container-low", "surface-container", "surface-container-high", "surface-container-highest", "surface-variant", "surface-bright"]) {
    staleTokens[`--m3-${role}`] = "#161616";
  }
  const { root, stored, tokens } = runBootstrap({
    [APPEARANCE_STORAGE_KEY]: JSON.stringify({ ...appearance, themeTokens: staleTokens, themeIsDark: true }),
  });
  const expected = createMaterialTheme(appearance.seed, true, appearance.contrast, true);

  assert.deepEqual(tokens, new Map(Object.entries(expected)));
  assert.deepEqual(JSON.parse(stored.get(APPEARANCE_STORAGE_KEY)).themeTokens, expected);
  assert.equal(root.dataset.theme, "amoled");
});

test("storage failures leave the default appearance visible and clear the pending guard", () => {
  const { root, tokens } = runBootstrap({}, { blockedStorage: true });
  assert.equal(root.dataset.appearancePending, undefined);
  assert.equal(tokens.size, 0);
});
