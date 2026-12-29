import assert from "node:assert/strict";
import { catalog, appearance } from "../src/content/schema.ts";
import { eventStatus } from "../api/event.mjs";
export const sample = {
  id: "fixture",
  slug: "sample-only",
  title: "Layout fixture",
  description: "Only used in automated tests",
  category: "Workshop",
  start: "2024-01-01T10:00:00+05:30",
  end: "2024-01-01T12:00:00+05:30",
  status: "published",
  featured: false,
  location: "Test",
  registration: null,
  image: "/images/generated/event.svg",
  design: {
    accent: "teal",
    layout: "compact",
    album: "Demo",
    faq: [{ question: "Fixture?", answer: "Yes" }],
  },
};
export const fixture = {
  events: [sample],
  gallery: [
    {
      id: "demo",
      caption: "Test illustration",
      album: "Demo",
      image: "/images/generated/gallery.svg",
    },
  ],
  resources: [],
  certificates: [
    {
      id: "test-only",
      event: sample.id,
      recipient: "TEST FIXTURE",
      date: "2024-01-02",
      verified: true,
      verification: "https://example.org/test",
    },
  ],
};
for (const r of [sample, fixture.gallery[0]]) delete r.image;
assert.equal(catalog.parse(fixture).events[0].design.accent, "teal");
assert.equal(appearance({ accent: "bad" }).accent, "purple");
assert.equal(appearance({ layout: "compact" }).certificates, true);
assert.equal(appearance({ certificates: false }).certificates, false);
for (const patch of [
  { end: "2023-10-11T10:00:00Z" },
  { category: "invalid" },
  { registration: "javascript:alert(1)" },
  { design: { template: "../secret" } },
  { design: { resources: ["missing"] } },
])
  assert(
    !catalog.safeParse({ ...fixture, events: [{ ...sample, ...patch }] })
      .success,
  );
assert(!catalog.safeParse({ ...fixture, events: [sample, sample] }).success);
assert(!catalog.safeParse({ ...fixture, events: [] }).success);
assert.equal(await eventStatus("missing", []), 404);
if (!process.env.VITE_SUPABASE_URL)
  assert.equal(await eventStatus(sample.slug, [sample]), 200);
console.log("Content fixtures passed");
