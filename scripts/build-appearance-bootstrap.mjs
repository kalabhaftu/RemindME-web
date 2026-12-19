import { build } from "esbuild";

await build({
  entryPoints: ["src/lib/design/appearance-bootstrap.ts"],
  bundle: true,
  platform: "browser",
  format: "iife",
  target: "es2022",
  minify: true,
  outfile: "public/appearance-bootstrap.js",
});
