import { readFileSync } from "node:fs";
import { eventStatus } from "../api/event.mjs";
import rules from "../vercel.json" with { type: "json" };
export async function pageStatus(path, events) {
  if (path === "/") return 200;
  const route = rules.routes
    .slice(1)
    .find((r) => new RegExp("^" + r.src + "$").test(path));
  return route?.dest.startsWith("/api/")
    ? eventStatus(path.split("/")[2], events)
    : route?.status || 200;
}
export function previewRoutes(server) {
  server.middlewares.use(async (req, res, next) => {
    if (!req.headers.accept?.includes("text/html")) return next();
    const path = new URL(req.url, "http://localhost").pathname;
    res.statusCode = await pageStatus(path);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(readFileSync("dist/index.html"));
  });
}
