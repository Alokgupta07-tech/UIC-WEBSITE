import { readFileSync } from "node:fs";
import content from "../src/content/club.json" with { type: "json" };
export async function eventStatus(slug, events = content.events) {
  if (typeof slug !== "string" || !/^[a-z0-9-]+$/.test(slug)) return 404;
  const event = events.find((e) => e.slug === slug || e.id === slug);
  const host = process.env.VITE_SUPABASE_URL,
    key =
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY;
  if (!host || !key) return event?.status === "published" ? 200 : 404;
  const id = event?.id || slug;
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))
    return event?.status === "published" ? 200 : 404;
  try {
    const res = await fetch(
      host + "/rest/v1/events?select=id&id=eq." + id + "&is_published=eq.true",
      { headers: { apikey: key }, signal: AbortSignal.timeout(6000) },
    );
    return res.ok ? ((await res.json()).length ? 200 : 404) : 503;
  } catch {
    return 503;
  }
}
export default async function handler(req, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.statusCode = await eventStatus(req.query.slug);
  res.end(readFileSync("dist/index.html"));
}
