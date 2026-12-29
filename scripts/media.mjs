import fs from "node:fs";
import sharp from "sharp";
import { catalog } from "../src/content/schema.ts";
import raw from "../src/content/club.json" with { type: "json" };
const club = catalog.parse(raw),
  dir = "public/images/generated/",
  manifest = {},
  sets = {};
fs.mkdirSync(dir, { recursive: true });
function write(file, data) {
  if (!fs.existsSync(file) || !fs.readFileSync(file).equals(Buffer.from(data)))
    fs.writeFileSync(file, data);
}
function make(name, data, subject = name) {
  const file = dir + name;
  write(file, data);
  manifest[name] = { subject, generated: true };
}
const hero = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 500" width="560" height="500">
<defs>
<linearGradient id="gold"><stop stop-color="#f2993b"/><stop offset=".19" stop-color="#fff8bd"/><stop offset=".46" stop-color="#ffcb5d"/><stop offset=".76" stop-color="#e07726"/><stop offset="1" stop-color="#ffe58e"/></linearGradient>
<linearGradient id="base" x2=".9" y2=".5"><stop stop-color="#cabaff"/><stop offset=".38" stop-color="#8053f3"/><stop offset="1" stop-color="#351f91"/></linearGradient>
<radialGradient id="glow"><stop stop-color="#9776ff" stop-opacity=".9"/><stop offset="1" stop-color="#9776ff" stop-opacity="0"/></radialGradient>
</defs>
<circle cx="280" cy="250" r="247" fill="url(#glow)"/>
<g stroke="#d9d5ff" fill="none" stroke-opacity=".45"><circle cx="280" cy="250" r="190" stroke-dasharray="2 7"/><ellipse cx="280" cy="245" rx="268" ry="94" transform="rotate(-22 280 245)"/><ellipse cx="280" cy="245" rx="245" ry="134" transform="rotate(29 280 245)"/></g>
<g transform="rotate(9 280 240)">
<ellipse cx="280" cy="423" rx="116" ry="14" fill="#241553" opacity=".4"/>
<path d="M180 148H120Q129 258 226 257M375 148H440Q431 258 334 257" stroke="url(#gold)" fill="none" stroke-width="19" stroke-linejoin="round"/>
<path fill="url(#gold)" d="M260 260H300Q286 333 341 339V365H219V339Q274 333 260 260"/>
<path fill="url(#gold)" d="M165 112H395Q390 291 280 300Q170 291 165 112"/>
<ellipse fill="#ffeb9f" cx="280" cy="112" rx="116" ry="22"/><ellipse fill="#bc622b" cx="280" cy="111" rx="105" ry="14"/>
<path fill="#fffbe0" d="M280 152L297 187L336 193L308 221L315 261L280 242L245 261L252 221L224 193L263 187Z"/>
<rect x="194" y="344" width="172" height="56" rx="14" fill="url(#base)"/><rect x="236" y="356" width="88" height="28" rx="6" fill="url(#gold)"/>
</g>
<path fill="#fff" d="M98 58l6 21 20 5-20 6-6 21-6-21-20-6 20-5ZM453 270l4 15 16 5-16 4-4 16-5-16-16-4 16-5ZM286 22l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z"/>
</svg>`;
make("hero.svg", hero);
const wrap = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">${body}</svg>`;
make(
  "certificate.svg",
  wrap(
    '<rect width="1200" height="630" fill="#fffcf7"/><path fill="#623aba" d="M0 0h370L0 146ZM1200 630H830l370-146Z"/><path stroke="#cc9c45" fill="none" stroke-width="4" d="M25 25H1175V605H25Z"/>',
  ),
);
function abstract(name, title) {
  const hue = 205 + ([...title].reduce((s, c) => s + c.charCodeAt(0), 0) % 65);
  const lines = Array.from(
    { length: 28 },
    (_, i) =>
      `<ellipse cx="${380 + i * 18}" cy="315" rx="${220 + i * 4}" ry="140" transform="rotate(${i * 5} 600 315)" fill="none" stroke="#fff" stroke-width="4" opacity=".42"/>`,
  ).join("");
  make(
    name + ".svg",
    wrap(
      `<rect width="1200" height="630" fill="hsl(${hue},64%,40%)"/>${lines}<circle cx="600" cy="315" r="55" fill="#ffd47c"/>`,
    ),
    title,
  );
}
for (const kind of ["event", "resource", "gallery"]) {
  abstract(kind, kind);
  for (const r of club[kind === "gallery" ? kind : kind + "s"]) {
    abstract(
      kind + "-" + r.id,
      (r.category || r.album || kind) + " " + (r.title || r.caption),
    );
    for (const src of [
      r.image,
      r.design?.hero,
      r.design?.card,
      r.design?.template,
    ]) {
      if (!src?.startsWith("/")) continue;
      const file = "public" + src,
        info = await sharp(file).metadata();
      if (
        !["jpeg", "png", "avif", "heif", "webp"].includes(info.format) ||
        info.width < 128 ||
        info.height < 80 ||
        fs.statSync(file).size > 8e6
      )
        throw Error(file);
      const sizes = [];
      for (const width of new Set([
        Math.min(info.width, 480),
        Math.min(info.width, 1120),
      ])) {
        const name = src.slice(1).replaceAll("/", "-") + "-" + width + ".webp";
        make(
          name,
          await sharp(file).resize(width).webp({ quality: 82 }).toBuffer(),
          src,
        );
        sizes.push("/images/generated/" + name + " " + width + "w");
      }
      sets[src] = sizes.join(", ");
    }
  }
}
if (!fs.existsSync("public/favicon.jpg"))
  write(
    "public/favicon.jpg",
    await sharp(Buffer.from(hero))
      .resize(256, 256)
      .flatten({ background: "#241948" })
      .jpeg()
      .toBuffer(),
  );
const icon = await sharp("public/favicon.jpg").metadata();
if (
  icon.format !== "jpeg" ||
  icon.width < 32 ||
  icon.height < 32 ||
  fs.statSync("public/favicon.jpg").size > 500000
)
  throw Error("Invalid favicon");
const social = wrap(
  '<rect width="1200" height="630" fill="#22184e"/><g fill="white" font-family="sans-serif" font-size="88" font-weight="bold"><text x="70" y="270">Unstop</text><text x="70" y="380">Igniters Club</text></g>',
);
make(
  "social.jpg",
  await sharp(Buffer.from(social))
    .composite([{ input: Buffer.from(hero), left: 640, top: 65 }])
    .jpeg()
    .toBuffer(),
);
write(dir + "manifest.json", JSON.stringify(manifest, null, 2));
write("src/content/images.json", JSON.stringify(sets, null, 2));
const origin =
  process.env.VITE_SITE_URL?.replace(/\/$/, "") ||
  "https://uic-website-seven.vercel.app";
const paths = [
  "",
  "events",
  "gallery",
  "about",
  "contact",
  "resources",
  "team",
  "achievements",
  "certified-students",
  "terms",
  "privacy",
  ...club.events
    .filter((e) => e.status === "published")
    .map((e) => "events/" + e.slug),
];
write(
  "public/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths
      .map((p) => "<url><loc>" + origin + "/" + p + "</loc></url>")
      .join("\n") +
    "\n</urlset>",
);
write(
  "public/robots.txt",
  "User-agent: *\nDisallow: /admin\nDisallow: /dashboard\nDisallow: /auth\nSitemap: " +
    origin +
    "/sitemap.xml\n",
);
