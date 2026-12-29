# Unstop Igniters Club (UIC) Website

Welcome to the official web platform for the **Unstop Igniters Club**! This platform is built to manage our community events, showcase our team, maintain a dynamic photo gallery, and engage with our members.

## 🚀 Features

- **Event Management:** Create, publish, and manage upcoming and past events. Includes integration with Unstop registration links.
- **Member Dashboard:** Personal portal at `/dashboard` showing the signed-in member's profile, registered and past events, recorded attendance, certificates, and an activity progress summary.
- **Certificate QR Verification:** Members scan the QR code printed on a physical UIC certificate with their camera (or upload a photo of it) to confirm authenticity and view the full verification record.
- **Public Certificate Verification:** Anyone with a certificate's link can verify it at `/verify/certificate/:token` without signing in. The page exposes only the details already printed on the certificate.
- **Certificate Administration:** Issue certificates per event (individually or for everyone who redeemed an attendance code), revoke or restore them, export CSV, and download the printable QR code.
- **Dynamic Gallery:** Showcase photos and memories from past club events.
- **Team Directory:** Display active team members, their roles, and social profiles.
- **Role-Based Access Control (RBAC):** Secure admin dashboard with varying levels of permissions (`super_admin`, `admin`, `member`).
- **Super Admin Protection:** Database-level security ensuring the club owner account is permanently protected and cannot be tampered with.
- **Dynamic Site Settings:** Update community counters, contact information, and social links directly from the admin dashboard.

## 🛠️ Tech Stack

- **Frontend:** React (Vite), TypeScript
- **Styling:** Tailwind CSS, shadcn/ui
- **State Management:** React Query (@tanstack/react-query)
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage)
- **Routing:** React Router DOM
- **Icons:** Lucide React

## Build and preview

Use Node 24 and npm. Run from the extracted project directory.

```sh
npm ci
npm run dev
npm run validate:content
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:visual
npm run preview
```

Vite serves development on port 8080 and previews the production output on port 4173. Use preview to test HTTP status codes. The development SPA uses Vite's built-in fallback. A server must handle direct links to client routes. On Vercel deploy the source project with the Vite preset, Node 24, build command `npm run build`, and output directory `dist`. Keep `api/event.mjs` and `vercel.json` alongside the source. Uploading only dist to a generic static host loses the event status handler. Connect the repository in Vercel and enable Git previews for pull requests. Check the deployment with a real slug, an unknown slug and an unknown page before promoting it.

The browser suite uses production assets, the route patterns and event lookup locally. It checks screenshots at 360, 768 and 1440 px, overflow, image decoding, HTTP responses, filters, error messages, gallery controls and selected axe rules. It also builds a separate synthetic dataset under .fixture for visual checks. Never deploy .fixture or visual-results. Run these tests with no backend environment variables. GitHub Actions stores the screenshots as artifacts. This suite does not validate the Vercel platform or third-party services.

## Supabase and permissions

Public browsing works without an environment file. Contact opens a draft in the visitor's email application and the visitor must send it. Sign-in and newsletter enrollment are unavailable in that mode. The public club address is in src/content/index.ts. Approved Instagram and LinkedIn links come from site_settings.

Copy .env.example to .env.local for development. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY together. Use only a public publishable or anon key. Set VITE_SITE_URL to the canonical HTTPS origin without a trailing slash, also in the build environment for sitemap generation. On Vercel make the same public configuration available to the function and the build. Keep private credentials in server-side secret storage. Enable Google in Supabase, allow the exact /dashboard callback for each trusted origin, and only then set VITE_GOOGLE_AUTH=true. VITE_ANALYTICS defaults to false. Review legal text and any consent obligations before enabling analytics.

Review migrations against a staging database before applying missing changes. Confirm RLS for published events, team and media reads, anonymous inserts into contact_messages and newsletter_subscribers, and administrative role changes. Verify the owner UUID independently and assign super_admin in the trusted database console. The browser no longer grants privileges by matching an email address. The fresh-install protection migration guards the stored role and no longer seeds an email. Existing deployments require separate migration review. Confirm access, account recovery, submission limits and duplicate subscriptions in staging.

## Publish or customize an event

Edit src/content/club.json, following the two archived listings. These use the scheduled start and venue in scripts/seed-events.cjs for the October 2025 orientation and April 2026 buildathon described on About. The original seed includes unconfirmed examples. Do not run it against production. Check scheduled details with the club before release. No participation or award is implied.

1. Choose unique lowercase hyphenated id and slug values. Supply title, description, category, location, start and end with explicit ISO timezone offsets, featured, registration and status. Use null for an unknown end or missing registration. The event moves to past at its end, or start if the end is unknown. Categories are Workshop, Hackathon, Networking, Seminar, Competition and Other. The status can be draft or published. All JSON is bundled and public, including drafts. Store confidential material elsewhere.
2. For live records publish in the existing admin dashboard. Use the Supabase UUID as the JSON id when adding custom styling and a friendly slug to a remote event. Remote publication controls visibility for UUIDs when connected. Local non-UUID listings appear alongside remote events, with duplicate titles resolved in favor of the remote listing. Remote records without local mappings retain their UUID URLs. Sync is by public reads. Rebuild after editing JSON.
3. The optional design object accepts accent (purple, blue or teal), layout (wide or compact), hero and card image paths, cta text, link, schedule text, venue, resources (resource ids), album (local album name), faq (question and answer objects), certificates (boolean) and template (background image). Omitted settings use defaults. Schema errors stop publication. Use HTTPS links. Never put secrets, private meeting URLs, sensitive information or unapproved student details in public files.
4. Use the existing verification and issuance workflow for real credentials. Public showcase cards require owner-approved public records with unique id, event id in event, recipient, date (YYYY-MM-DD), an actual HTTPS verification URL and verified set to true. This flag is an editorial assertion. Check the evidence and consent first. The template applies to public showcase cards. Issued PDFs keep the recorded signing template. Keep personally identifying records in Supabase instead of source control.
5. Add resource objects with id, title, description and link, or gallery objects with id, album and caption. Both accept image. Supabase supplies the gallery when connected. Team and active student profiles come from the existing admin tools. Empty directories are intentional when no valid data exists.

## Media workflow

Place manual JPG, PNG, WebP or AVIF files under public/images outside generated and reference them by root-relative path, or use a trusted HTTPS image URL. The event card or hero override wins over shared artwork. Run npm run generate:media after edits. The validate:images, validate:events and validate:content commands run the same combined checks. Local catalog rasters must be at least 128 by 80 and at most 8 MB. Sharp generates responsive WebP variants. The deterministic SVG illustrations, certificate background, social card and manifest live under public/images/generated. The pipeline preserves the supplied favicon and checks it separately. Reserve generated paths for the build. Remote images are checked for safe URL syntax and fall back in the browser. Remote originals remain on their host. No external generator receives content. Validate, rebuild and review screenshots before release.

## 🎓 Certificates & QR Verification

The certificate system migrations are `supabase/migrations/20260913000000_certificates.sql`, `supabase/migrations/20261028000000_certificate_management.sql`, `supabase/migrations/20261029000000_certificate_download_counter.sql`, and `supabase/migrations/20261030000000_certificate_recipient_category.sql`, in that order. Run any unapplied migrations in the Supabase SQL Editor before issuing certificates. The category migration adds admin-reviewed participant and contributor classification to the issue and verification flows. Existing certificates are left unclassified for administrator review. If PostgREST reports a missing certificate column (often `PGRST204`), apply the relevant migration and refresh the schema cache from Supabase **Project Settings → API** (or run `NOTIFY pgrst, 'reload schema';` as a database owner).

Official certificate signature PNGs are bundled under `public/assets/certificates/signatures/` and loaded through the shared signatory configuration. The preview, print view, downloadable PDFs, and email PDF attachments use these same assets. Missing signature files block issuing or generating signed PDFs rather than substituting typed text.

Certificate email delivery requires a configured Resend account authorized to send from `club.igniter@srmap.edu.in`. Set Edge Function secrets `RESEND_API_KEY`, `SENDER_EMAIL=club.igniter@srmap.edu.in`, and `SITE_URL` to the deployed site origin, then deploy with `supabase functions deploy send-certificate-email`. The function checks admin access, resolves the recipient from the stored certificate, reserves the record against concurrent sends, attaches a generated signed PDF, and records provider acceptance or failure. Test delivery goes only to the explicitly entered test address. Before live sending, verify the sender/domain with the provider and institutional IT. Use only the SPF/DKIM/DMARC values generated for the verified domain. The provider acceptance state is not delivery confirmation; this project does not currently process delivery webhooks.

Bulk Distribution currently sends personalized messages sequentially while the Admin page remains open. Failed recipients can be retried individually; accepted messages are excluded. A durable background campaign queue, delivery webhooks, and automatic retry processing are not implemented yet. Do not treat the live-send button as a queue that continues after the browser closes.

How it works:

1. **Issue** — an admin opens **Admin → Certificates**, picks an event, and issues certificates. The Faculty Coordinator signature is on the left; Revanth Boina, President, is on the right. Their printed names, role labels, and PNG assets come from one shared configuration. The certificate number (`UIC-YYYY-NNNNN`) and opaque verification token are generated by the database.
2. **Print** — the downloadable landscape PDF includes both transparent signature images and its verification QR code. The QR encodes `https://<VITE_SITE_URL>/verify/certificate/<token>`.
3. **Verify** — scanning the code opens the public verification page, or a signed-in member can scan it from **Dashboard → Scan Certificate** using their camera or an uploaded photo.

Security notes:

- Event name, date and weekday are always read from the linked event record, so a certificate can never drift out of sync with its event. Weekdays are calculated, never stored.
- A member can only read their own certificates; RLS matches on their account id or verified email. Changing an id in the URL cannot expose someone else's private data.
- Public verification runs through a `SECURITY DEFINER` function that returns only the details already printed on the certificate. Recipient emails, account ids and verification tokens are never returned.
- Revoking a certificate keeps the record but makes scans report it as no longer valid, and hides its downloadable file.

Attendance is the source of truth for the dashboard's "Attended" state: it comes from attendance codes redeemed at the venue (or an `attended` flag on a registration). An event simply being in the past is never treated as attendance.

## 🛡️ Admin Access & Initial Setup

The platform uses Supabase Authentication. When setting up a new environment:
1. Sign up through the website.
2. In your Supabase Dashboard, manually assign the `admin` or `super_admin` role to your user in the `user_roles` table to gain access to the Admin Dashboard.
3. Once logged in as a Super Admin, you can use the secure UI to promote other registered users to the Admin role.

## 🤝 Contributing

Contributions are welcome! Please follow these steps:
1. Fork the repository.
2. Create a new branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
