import { z } from "zod";
export const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const url = z
  .string()
  .url()
  .regex(/^https:\/\//i)
  .refine((s) => {
    try {
      const u = new URL(s);
      return !u.username && !u.password;
    } catch {
      return false;
    }
  });
const image = z.union([
  url,
  z.string().regex(/^\/[\w/-]+\.(jpg|jpeg|webp|png|avif)$/i),
]);
const label = z.string().trim().min(1).max(160);
const date = z.string().datetime({ offset: true });
export const categories = [
  "Workshop",
  "Hackathon",
  "Networking",
  "Seminar",
  "Competition",
  "Other",
] as const;
export const design = z
  .object({
    accent: z.enum(["purple", "blue", "teal"]).default("purple"),
    layout: z.enum(["wide", "compact"]).default("wide"),
    hero: image.optional(),
    card: image.optional(),
    template: image.optional(),
    certificates: z.boolean().default(true),
    cta: label.default("Register now"),
    link: url.optional(),
    schedule: label.optional(),
    venue: label.optional(),
    resources: z.array(slug).default([]),
    album: label.optional(),
    faq: z.array(z.object({ question: label, answer: label })).default([]),
  })
  .strict();
export const eventSchema = z
  .object({
    id: slug,
    slug,
    title: label,
    description: z.string().trim().min(1),
    category: z.enum(categories),
    start: date,
    end: date.nullable(),
    location: label,
    registration: url.nullable(),
    image: image.optional(),
    featured: z.boolean(),
    status: z.enum(["draft", "published"]),
    design: design.default({}),
  })
  .strict()
  .refine(
    (e) => e.end === null || Date.parse(e.start) <= Date.parse(e.end),
    "Invalid event interval",
  );
const unique = <T extends z.ZodTypeAny>(item: T) =>
  z
    .array(item)
    .refine(
      (rows) => new Set(rows.map((r) => r.id)).size === rows.length,
      "Duplicate ID",
    );
export const catalog = z
  .object({
    events: unique(eventSchema),
    resources: unique(
      z.object({
        id: slug,
        title: label,
        description: label,
        link: url,
        image: image.optional(),
      }),
    ),
    gallery: unique(
      z.object({
        id: slug,
        album: label,
        caption: label,
        image: image.optional(),
      }),
    ),
    certificates: unique(
      z.object({
        id: slug,
        event: slug,
        recipient: label,
        date: z.string().date(),
        verification: url,
        verified: z.literal(true),
      }),
    ),
  })
  .strict()
  .refine((c) => {
    const keys = new Map();
    for (const e of c.events) {
      for (const k of [e.id, e.slug]) {
        if (keys.has(k) && keys.get(k) !== e.id) return false;
        keys.set(k, e.id);
      }
      if (
        e.design.resources.some(
          (id) => !c.resources.some((r) => r.id === id),
        ) ||
        (e.design.album && !c.gallery.some((g) => g.album === e.design.album))
      )
        return false;
    }
    return c.certificates.every((r) =>
      c.events.some((e) => e.id === r.event && e.status === "published"),
    );
  }, "Ambiguous event or missing reference");
export function appearance(value: unknown) {
  const parsed = design.safeParse(value);
  return parsed.success ? parsed.data : design.parse({});
}
