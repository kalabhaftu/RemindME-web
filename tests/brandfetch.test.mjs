import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { getBrandfetchLogoUrl, isBrandfetchIconUrl } from "../src/lib/brandfetch.ts";
import { getNameInitials } from "../src/lib/name-initials.ts";

const pickerSource = readFileSync(new URL("../src/components/subscriptions/BrandPicker.tsx", import.meta.url), "utf8");

test("brand logos are resolved from a live selected domain, without a built-in brand catalogue", () => {
  const previousClientId = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID;
  process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID = "public-test-client";

  try {
    assert.equal(
      getBrandfetchLogoUrl("example.test"),
      "https://cdn.brandfetch.io/domain/example.test/w/128/h/128/icon.webp?c=public-test-client",
    );
  } finally {
    if (previousClientId === undefined) delete process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID;
    else process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID = previousClientId;
  }

  assert.match(pickerSource, /api\.brandfetch\.io\/v2\/search\/\$\{encodeURIComponent\(submittedQuery\)\}\?c=\$\{encodeURIComponent\(clientId\)\}/);
  assert.match(pickerSource, /onSelect\(\{ domain: brand\.domain, icon: brand\.icon \}\)/);
  assert.match(pickerSource, /<List[^>]*aria-label="Matching brands"/);
  assert.match(pickerSource, /<ListItem[\s\S]*?selected=\{logoDomain === brand\.domain\}/);
  assert.match(pickerSource, /<Button[\s\S]*?variant="tonal"/);
  assert.doesNotMatch(pickerSource, /\b(?:Netflix|Spotify|ChatGPT|OpenAI|Claude)\b/);
});

test("logo search can use an exact website without changing the subscription name", () => {
  assert.match(pickerSource, /const \[searchTerm, setSearchTerm\] = useState\(name\)/);
  assert.match(pickerSource, /id="subscription-logo-search"[\s\S]*?ariaLabel="Search logo by name or website"/);
  assert.match(pickerSource, /value=\{searchTerm\}[\s\S]*?setSearchTerm\(event\.detail\.value\)/);
  assert.match(pickerSource, /Search by brand name or exact website domain\. Confirm the domain before choosing\. Your subscription name stays the same\./);
  assert.match(pickerSource, /const query = searchTerm\.trim\(\)/);
  assert.match(pickerSource, /onSelect\(\{ domain: brand\.domain, icon: brand\.icon \}\)/);
});

test("only Brandfetch HTTPS CDN icons can be used as search previews", () => {
  assert.equal(isBrandfetchIconUrl("https://cdn.brandfetch.io/example/icon.webp"), true);
  assert.equal(isBrandfetchIconUrl("http://cdn.brandfetch.io/example/icon.webp"), false);
  assert.equal(isBrandfetchIconUrl("https://example.com/logo.webp"), false);
  assert.equal(isBrandfetchIconUrl(undefined), false);
});

test("avatar initials preserve emoji and other supplementary Unicode characters", () => {
  assert.equal(getNameInitials("Frut 🍪"), "F🍪");
  assert.equal(getNameInitials("👩🏽‍💻 Reminder"), "👩🏽‍💻R");
  assert.equal(getNameInitials("  " ), "R");
});
