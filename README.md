# 1707.BEER · Escape 2026

An interactive New Year’s Eve invitation for Mumbai. A message from 2027 interrupts a fictional year deletion. The relay boots, prints messages, runs a diagnostic and recovers mail automatically. Each joke waits for a response and guests can go back through the five files. Launching the transfer flies through a procedural canvas wormhole straight to the invite. The receiver shows confirmed guests as a constellation, one named star each. Reduced motion skips the flight and reveals text immediately. Sound is optional.

Tap the commands or use Enter for the main command, 1–3 for replies, left arrow for the previous file and Esc to skip to the invitation. The launch accepts an upward swipe too. The browser remembers the reveal for this tab. Reboot the relay on the invitation to replay. No tracking scripts.

## Deploy on Vercel

1. Import this repo at the root using **Other** and Node.js 24. The included [vercel.json](vercel.json) builds the static files into `dist` and [api/rsvp.js](api/rsvp.js) runs as a [Vercel Function](https://vercel.com/docs/functions/runtimes/node-js).
2. Set the event variables below under **Project Settings → Environment Variables** for Production. Use fictional values for Preview to avoid disclosing the real address on test deployments. Redeploy after changes.
3. Connect **Neon Postgres** to the Vercel project. Use its pooled `DATABASE_URL` with TLS. If you have several databases or the integration uses a prefix, set `NEON_DATABASE_URL` to the intended Neon connection string. It takes precedence. Keep the URL server-side. Use a separate Neon branch for Preview where possible.
4. Redeploy and configure the custom domain. On the first valid RSVP request the server creates the `nye_1707` schema and tables if missing. The database role needs permission to create those objects. There is no runtime Redis dependency.
5. Submit and edit a test reply on Preview, then check the host list. The app separates preview, development and production rows. Even without database access the invite, directions and calendar remain available. A failed RSVP offers retry and contact guidance.

### Existing replies

If the previous version already collected replies, run `npm ci` and set both the Neon URL and the old `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in ignored `.env.local` on the host computer. Run `npm run import:redis` after switching traffic to Neon. This one-time command reads the old production hash and inserts missing guests under the original edit keys. It skips existing Postgres replies and leaves Redis unchanged. It is safe to repeat. Set `VERCEL_ENV=preview` to import only the old preview data. Verify counts with `npm run guests` before removing old credentials. Skip the import for a fresh event.

## Event variables

| Name | Required | Value |
| --- | --- | --- |
| `EVENT_ADDRESS` | Yes | Complete postal address, or the remaining address if using a separate venue line |
| `EVENT_STARTS_AT` | Yes | ISO 8601 timestamp with offset, e.g. `2026-12-31T19:30:00+05:30` (fictional example) |
| `EVENT_VENUE` | No | First line such as unit number and building. Leave blank if already in the address |
| `EVENT_MAPS_URL` | No | HTTPS Google Maps share URL for Directions and the map on `/whos-coming`. Defaults to the venue and address. |
| `EVENT_HOST_CONTACT` | No | Guest-facing contact instructions. Defaults to replying in the original chat |

In Google Maps select the venue or drop a pin, choose **Share → Copy link**, and paste the URL into `EVENT_MAPS_URL` in Vercel. Redeploy after changing it. Use a Google Maps link such as `https://maps.app.goo.gl/…` or `https://www.google.com/maps/search/?api=1&query=LATITUDE,LONGITUDE`. Keep the street address in `EVENT_ADDRESS` for the displayed details and calendar. Use a place link without a personal starting point.

Directions opens the supplied link on both pages and on the HTML fallback. Only the guest map asks the server to expand a shortened link. If it cannot identify a pin, the map shows the postal address with a notice and Directions still opens the original URL. A full coordinate link avoids shortener lookups.

The public JavaScript and static files contain no configured event values. The reveal fetches `/api/invite`. Vercel rewrites `/party.ics` and `/invite.html` to that function for calendar downloads and the no-JavaScript invite. Responses are marked private and non-cacheable. The production build rejects missing required settings. Unconfigured previews show contact and retry guidance.

**Visibility** — All event fields are visible to anyone who opens the invite or requests its endpoints. Do not put secrets in any EVENT_ field. Environment variables keep these values out of new source files and static builds. Earlier Git revisions, CI artifacts and existing deployments retain their original contents.

## Host guide

- **Constellation** — The landing page reads `GET /api/guests` every 30 seconds while visible and draws a real figure with one star per confirmed guest, from Polaris (1) and Canis Minor (2) to Ursa Major (20). Guests keep their star as the figure rearranges. Above 20 the extra guests appear as unnamed stars and count in the caption. Long names are shortened. Figures live in [public/constellations.js](public/constellations.js).
- **Guest list** — Open `nye_1707.rsvps` in Neon and filter by `environment`. For a private JSON report use `npm run guests` with the Neon URL in ignored `.env.local`. It reports production totals by default. Keep the output private.
- **Edits** — A random UUID in the guest’s local storage acts as their edit key. Only its SHA-256 digest is used as the guest key in Postgres. Each submission atomically replaces the same field with the latest display name, attendance, optional note and UTC update time. Anyone using that browser profile can see and edit that reply. A new browser, cleared storage or disabled storage can produce a second record. Guests should contact the host for cross-device corrections.
- **Access** — This is an open invitation. Shared links and social tags omit the address. Anyone with the link can submit, without identity checks. Anyone can read all confirmed display names, including earlier replies, on the landing page, at [1707.beer/whos-coming](https://1707.beer/whos-coming) or `GET /api/guests`. The manifest refreshes every 30 seconds while visible. Notes, declines, timestamps and keys stay out of the guest list. The embedded map sends the selected location to Google Maps. The function caps JSON size and rate-limits per hashed client IP in 60-second windows. Expired rate-limit rows are pruned on subsequent requests. The identifier is never included in a share link.
- **Party details** — The site displays the start in India Standard Time. End time is open. No dress code, plus-one field, deadline or tracking. Confirmed attendees can save a 1200 × 760 PNG pass with a wireframe wormhole, their display name, date, time and city. It omits the street address and edit key. The calendar uses UTC for the same instant. Directions use the configured Google Maps URL or search the venue and address.

## Development and verification

Use Node 24 and run `npm ci`.

- `npm run dev` runs a local-only server at http://127.0.0.1:1707 using `DEV_DATABASE_URL` for local RSVP writes. Set it to a development Postgres connection. If omitted, RSVP returns an error without connecting to production. It loads fictional data from [.env.example](.env.example) with optional overrides in ignored `.env.local`. Restart to rebuild after edits. The Vercel function never uses this development database.
- `npm run build` copies only public assets and validates runtime event settings for production.
- `npm test` checks validation, privacy, edits, failure handling, maps and calendar. Set `TEST_DATABASE_URL` to a disposable PostgreSQL database for the database integration test. CI uses a temporary PostgreSQL 17 service for this test and Chrome.
- With the demo values and dev server running, install Python Playwright and Chrome and run `python tests/browser.py` to exercise layouts, story, motion preferences, swipe, keyboard activation, offline retry and RSVP edits. Screenshots are written to `test-results/`.

## Editorial and assets

All ten references appear on every complete run. Five are shuffled diagnostic files. The others appear in chat, at the timeline fault, at 67%, in recovered mail and at launch. The archive keeps the full set.

- [Ravi Kishan](https://www.hindustantimes.com/htcity/cinema/exclusive-ravi-kishan-on-viral-meme-fest-gen-z-has-accepted-me-as-their-own-its-their-love-and-mahadevs-blessing-101786267803930.html), [Santy](https://www.ndtvprofit.com/trending/iphone-duos-rs-3-lakh-price-sparks-kidney-joke-from-santy-sharma-12038361/), [Saif’s KBC prize](https://www.livemint.com/news/trends/saifu-ko-ghee-do-how-saif-ali-khan-s-viral-kbc-moment-became-a-massive-unsponsored-ad-for-gowardhan-11792827676108.html), [Grout bhar denge](https://www.indiatoday.in/amp/trending-news/story/masons-grout-bhar-denge-fix-is-internets-answer-to-broken-hearts-cracked-heels-3045834-2026-11-25), [Jensen’s return](https://indianexpress.com/article/trending/trending-globally/jensen-huang-nvidia-return-comeback-memes-trump-ai-image-10975916/) and [GTA VI](https://www.rockstargames.com/VI/out-now) informed the dialogue.
- Varun Dhawan’s smile, Punch and 67 return from the previous version.
- Constellation positions and lines derive from [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD-3-Clause, © 2015 Olaf Frohn). Scorpius and Perseus follow the IAU figures listed by [Stellarium](https://github.com/Stellarium/stellarium).
- The downloadable pass keeps the procedural wireframe wormhole and never shows other guests. It shares the dial with the terminal, the relay icon and a locally hosted subset of [DM Mono](public/OFL.txt) under the SIL Open Font License.
