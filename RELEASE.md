# UIC website release notes

## Repository audit

The archive is an npm project with a Vite 5 build, React 18, TypeScript, Tailwind, Radix, React Router and TanStack Query. The public routes, gated dashboard, verification and administration pages share the same SPA. Supabase services read public tables and use Google OAuth, sessions and user_roles. Production hosting uses Vercel.

The former client threw on startup without Supabase variables. An unconditional Vercel rewrite returned HTTP 200 for unknown paths. The existing live host also returned 200 for both an invalid event and an unknown path during this audit. The reported favicon failure did not recur. The supplied file is a JPEG and the production preview serves it correctly. No existing deployment or database was modified.

## What changed

- src/content, src/services and src/pages now support local public content, safe URL handling, slug and category matching, event presentation settings, certificate cards and honest loading, error and empty states. Two archived listings come from the supplied calendar seed and About timeline. The other seed rows need confirmation.
- src/components/home, layout and src/index.css add the layered trophy illustration, reduced-motion behavior, responsive navigation and consistent styling. The hero uses CSS perspective and depth with an SVG illustration. It needs no WebGL context.
- API and hosting rules distinguish known pages, published event details, missing routes and event lookup outages. The auth screen omits provider instructions. Administrative access relies on stored roles. The previous browser-side owner recovery path and email-based migration seed were removed.
- scripts/media.mjs validates the local catalog and referenced raster files, produces generated illustrations, sharing artwork and responsive derivatives, and updates the canonical sitemap. The GitHub Actions workflow checks changes on pushes and pull requests.

## Before public launch

1. Verify the schedule and venues for the archived listings. Supply approved team profiles, photos, credentials, social links and new events through the admin workflow. No upcoming dates or recipients were invented. The local certificates list is empty. The test recipient and images belong only to the isolated fixture build.
2. Confirm Google redirects, public Supabase configuration, role policies, membership and admin access, newsletter delivery and form writes in staging. No live accounts, database writes or emails were used in testing. The local fallback creates a mail draft. No private key is needed for public browsing.
3. Review the original public signature assets, permission to publish records, legal wording and retention rules. Review the owner role migration before deploying a fresh database. Existing databases were left unchanged.
4. Deploy from source. Check Vercel function packaging and direct navigation status codes on a preview domain. The supplied dist archive contains static assets only. Remote media availability, third-party links and backend data may change after testing. Browser checks cover selected accessibility rules and screenshots. They do not constitute a full accessibility or performance audit.
