# 1707.BEER · Escape 2026

An interactive New Year’s Eve invitation for Mumbai. A message from 2027 interrupts a fictional year deletion. The relay boots, prints messages, runs a diagnostic and recovers mail automatically. Each joke waits for a response and guests can go back through the five files. Launching the transfer flies through a procedural canvas wormhole straight to the invite. Reduced motion skips the flight and reveals text immediately. Sound is optional.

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
| `EVENT_HOST_CONTACT` | No | Guest-facing contact instructions. Defaults to replying in the original chat |

The public JavaScript and static files contain no configured event values. The reveal fetches `/api/invite`. Vercel rewrites `/party.ics` and `/invite.html` to that function for calendar downloads and the no-JavaScript invite. Responses are marked private and non-cacheable. The production build rejects missing required settings. Unconfigured previews show contact and retry guidance.

**Visibility** — All event fields are visible to anyone who opens the invite or requests its endpoints. Do not put secrets in any EVENT_ field. Environment variables keep these values out of new source files and static builds. Earlier Git revisions, CI artifacts and existing deployments retain their original contents.

## Host guide

- **Guest list** — Open `nye_1707.rsvps` in Neon and filter by `environment`. For a private JSON report use `npm run guests` with the Neon URL in ignored `.env.local`. It reports production totals by default. Keep the output private.
- **Edits** — A random UUID in the guest’s local storage acts as their edit key. Only its SHA-256 digest is used as the guest key in Postgres. Each submission atomically replaces the same field with the latest display name, attendance, optional note and UTC update time. Anyone using that browser profile can see and edit that reply. A new browser, cleared storage or disabled storage can produce a second record. Guests should contact the host for cross-device corrections.
- **Access** — This is an open invitation. Shared links and social tags omit the address. Anyone with the link can submit, without identity checks. There is no guest-list API. The function caps JSON size and rate-limits per hashed client IP in 60-second windows. Expired rate-limit rows are pruned on subsequent requests. The identifier is never included in a share link.
- **Party details** — The site displays the start in India Standard Time. End time is open. No dress code, plus-one field, deadline or tracking. Confirmed attendees can save a decorative PNG pass with their display name, city and time. It omits the street address and edit key. The calendar uses UTC for the same instant. Directions use the supplied address as a Google Maps search.

## Development and verification

Use Node 24 and run `npm ci`.

- `npm run dev` runs a local-only server at http://127.0.0.1:1707 using `DEV_DATABASE_URL` for local RSVP writes. Set it to a development Postgres connection. If omitted, RSVP returns an error without connecting to production. It loads fictional data from [.env.example](.env.example) with optional overrides in ignored `.env.local`. Restart to rebuild after edits. The Vercel function never uses this development database.
- `npm run build` copies only public assets and validates runtime event settings for production.
- `npm test` checks validation, privacy, edits, failure handling, maps and calendar. Set `TEST_DATABASE_URL` to a disposable PostgreSQL database for the database integration test. CI uses a temporary PostgreSQL 17 service for this test and Chrome.
- With the demo values and dev server running, install Python Playwright and Chrome and run `python tests/browser.py` to exercise layouts, story, motion preferences, swipe, keyboard activation, offline retry and RSVP edits. Screenshots are written to `test-results/`.

## Editorial and assets

The 12 artifacts in [public/content.js](public/content.js) reference memes circulating in 2026. They do not claim a 2026 origin. Five files are drawn once per page, including two from the additional India selection. The archive always has the full set.

- [Google India’s Year in Search](https://trends.withgoogle.com/year-in-search/2026/in/), [India Today](https://www.indiatoday.in/trending-news/story/what-were-indias-biggest-meme-obsessions-in-2026-googles-top-10-list-has-the-answer-3057526-2026-12-09) and [Hindustan Times](https://www.hindustantimes.com/trending/top-5-memes-in-india-in-2026-santy-sharma-iphone-joke-varun-dhawans-grins-67-and-more-101796896769591.html) informed the penguin, asymmetric smile, Santy Sharma iPhone, Jaldi the Late, Ravi Kishan and 6–7 references.
- The host’s FSD supplied the reset, Punch, Fruit Love Island, Jimothy, Jupiter and Pord prompts. The diagnostic jokes are original. No meme clips or celebrity images are hosted.
- Procedural terminal graphics, original SVG icons, generated clockwork harbour on the downloadable souvenir and locally hosted subsets of [DM Mono](public/OFL.txt) and [Cormorant Garamond](public/OFL-Cormorant.txt) under the SIL Open Font License.
