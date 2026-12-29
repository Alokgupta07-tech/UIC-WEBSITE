import fs from "node:fs";
import http from "node:http";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { pageStatus } from "./check-routes.mjs";
import { fixture } from "./content-test.mjs";
import { build } from "vite";

const paths = [
  "/",
  "/events",
  "/events/orientation-2025",
  "/events/build-unstop-2k26",
  "/events/bad-slug",
  "/gallery",
  "/team",
  "/certified-students",
  "/resources",
  "/about",
  "/contact",
  "/auth",
  "/terms",
  "/privacy",
  "/nonexistent",
];
const failures = [];
let fixtures = false;
const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const root = fixtures ? ".fixture" : "dist";
  let file = root + path;
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.statusCode = await pageStatus(
      path,
      fixtures ? fixture.events : undefined,
    );
    file = root + "/index.html";
  }
  res.setHeader(
    "Content-Type",
    {
      html: "text/html",
      js: "text/javascript",
      css: "text/css",
      jpg: "image/jpeg",
      svg: "image/svg+xml",
      png: "image/png",
      webp: "image/webp",
    }[file.split(".").pop()] || "application/octet-stream",
  );
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: fs.existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
  args: ["--no-sandbox"],
});
fs.mkdirSync("visual-results", { recursive: true });
try {
  assert.equal(
    (await fetch(origin + "/favicon.jpg")).headers.get("content-type"),
    "image/jpeg",
  );
  async function visit(width, routes) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(12000);
    page.on("pageerror", (e) => failures.push(String(e)));
    page.on("requestfailed", (r) => {
      if (!r.failure().errorText.includes("ABORTED")) failures.push(r.url());
    });
    page.on("response", (r) => {
      if (r.status() >= 400 && r.request().resourceType() !== "document")
        failures.push(r.url());
    });
    page.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("404"))
        failures.push(m.text());
    });
    for (const path of routes) {
      const resp = await page.goto(origin + path);
      const missing = ["/events/bad-slug", "/nonexistent"].includes(path);
      assert.equal(resp.status(), missing ? 404 : 200);
      await page.locator("h1").first().waitFor();
      if (missing)
        await page.getByText("Page Not Found", { exact: true }).waitFor();
      if (path === "/auth")
        await page.getByText(/currently unavailable/).waitFor();
      if (path === "/events/orientation-2025")
        await page
          .getByRole("heading", {
            name: "Unstop Igniters Club Orientation 2025",
          })
          .waitFor();
      if (path === "/events") {
        await page.getByRole("button", { name: "Hackathon" }).click();
        await page
          .getByRole("heading", { name: "Build Unstop 2k26" })
          .waitFor();
        await page.getByLabel("Search events").fill("no such event");
        await page.getByText("No Events Found").waitFor();
        await page.getByText("Clear Filters").click();
        await page.getByRole("button", { name: "Workshop" }).click();
        assert(page.url().endsWith("category=workshop"));
        await page.getByText("Clear Filters").click();
      }
      if (path === "/contact") {
        await page.locator("main button[type=submit]").click();
        await page.getByText(/at least 2 characters/).waitFor();
      }
      if (fixtures && path.startsWith("/events?"))
        await page
          .getByText("Layout fixture", { exact: true })
          .first()
          .waitFor();
      if (fixtures && path === "/gallery") {
        await page.getByRole("button", { name: /Demo/ }).first().click();
        await page
          .getByRole("img", { name: "Test illustration" })
          .first()
          .click();
        await page.getByRole("dialog").waitFor();
        await page.keyboard.press("Escape");
      }
      if (fixtures && !path.includes("?") && path !== "/gallery")
        await page.locator(".credential").waitFor();
      await page.evaluate(async () => {
        await Promise.all(
          [...document.images].map((i) => {
            i.loading = "eager";
            return i.decode().catch(() => null);
          }),
        );
      });
      if (width === 360) {
        await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
        const problems = await page.evaluate(async () =>
          (
            await window.axe.run(document, {
              runOnly: {
                type: "rule",
                values: [
                  "image-alt",
                  "button-name",
                  "link-name",
                  "label",
                  "document-title",
                  "html-has-lang",
                  "nested-interactive",
                  "aria-valid-attr",
                  "aria-required-attr",
                  "duplicate-id-aria",
                ],
              },
            })
          ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        );
        if (problems.length) console.log(path, JSON.stringify(problems));
        if (problems.length) failures.push([path, problems]);
      }
      const issues = await page.evaluate(() => [
        document.documentElement.scrollWidth > innerWidth,
        !!document.querySelector(
          'a[href="#"],a:not([href]),button:not([aria-label]):empty',
        ),
        [...document.images].some((i) => !i.naturalWidth),
      ]);
      if (issues.some(Boolean)) failures.push([path, width, issues]);
      await page.screenshot({
        path:
          "visual-results/" +
          (fixtures ? "fixture" : "site") +
          width +
          path.replace(/\W/g, "_") +
          ".png",
        fullPage: true,
      });
    }
    await page.close();
    console.log(width, routes.length, "routes", failures);
  }
  if (!process.env.ONLY_FIXTURES)
    for (const width of [360, 768, 1440]) await visit(width, paths);
  if (!process.env.SKIP_FIXTURES) {
    fixtures = true;
    await build({
      logLevel: "error",
      build: { outDir: ".fixture", minify: false },
      plugins: [
        {
          name: "fixtures",
          enforce: "pre",
          load(id) {
            if (id.endsWith("/content/club.json"))
              return JSON.stringify(fixture);
          },
        },
      ],
    });
    for (const kind of ["event", "gallery"])
      fs.copyFileSync(
        ".fixture/images/generated/" + kind + ".svg",
        ".fixture/images/generated/" +
          kind +
          "-" +
          (kind === "event" ? "fixture" : "demo") +
          ".svg",
      );
    for (const width of [360, 768, 1440])
      await visit(width, [
        "/events?category=wOrKsHoP",
        "/events/sample-only",
        "/gallery",
        "/certified-students",
      ]);
  }
  assert.deepEqual(failures, []);
} finally {
  server.close();
  await browser.close();
}
