# 1707.BEER · Escape 2026

An interactive New Year’s Eve invitation for Mumbai. A message from 2027 interrupts a fictional year deletion. Guests can skip to the invitation from every scene. The static site uses browser modules, a custom pixel font, locally served artwork and an optional Web Audio chime. No tracking scripts or runtime packages.

## Deploy on Vercel

1. Import this repo at the root using **Other** and Node.js 24. The included [vercel.json](vercel.json) builds the static files into `dist` and [api/rsvp.js](api/rsvp.js) runs as a [Vercel Function](https://vercel.com/docs/functions/runtimes/node-js).
2. Set the event variables below under **Project Settings → Environment Variables** for Production. Use fictional values for Preview to avoid disclosing the real address on test deployments. Redeploy after changes.
3. Connect an [Upstash Redis](https://upstash.com/docs/redis/features/restapi) database through Vercel Marketplace or set **UPSTASH_REDIS_REST_URL** and **UPSTASH_REDIS_REST_TOKEN** in the project's server environment. Use the read/write token. The KV_REST_API_URL and KV_REST_API_TOKEN pair also works. Configure Preview separately if needed. Never put secrets in the repo, public files or browser code.
4. Deploy again after setting credentials. Add `1707.beer` under Domains and follow Vercel’s DNS instructions. Change `event.url` if hosting elsewhere.
5. Smoke test on a preview with a test reply, reload and change the answer. Confirm one record in the preview bucket. In production, verify the host’s own RSVP before distributing the link.

The invitation, directions and calendar work without Redis. A missing database produces a retry message and host-contact instructions. Only a successful write confirms attendance.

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

- **Guest list** — Open the Upstash Data Browser and inspect the Redis hash `nye:2027:guests`. Preview uses `nye:2027:preview`. Alternatively set the REST variables in an ignored `.env.local` file and run `npm run guests` for JSON with totals and the current replies. Keep this output private. Remove guest data from Redis when no longer needed.
- **Edits** — A random UUID in the guest’s local storage acts as their edit key. Only its SHA-256 digest is used as a Redis field. Each submission atomically replaces the same field with the latest display name, attendance, optional note and UTC update time. Anyone using that browser profile can see and edit that reply. A new browser, cleared storage or disabled storage can produce a second record. Guests should contact the host for cross-device corrections.
- **Access** — This is an open invitation. Shared links and social tags omit the address. Anyone with the link can submit, without identity checks. There is no guest-list API. The function caps JSON size and rate-limits per hashed client IP for 60 seconds on Vercel. The identifier is never included in a share link.
- **Party details** — The site displays the start in India Standard Time. End time is open. No dress code, plus-one field, deadline or tracking. Confirmed attendees can save a decorative PNG pass with their display name, city and time. It omits the street address and edit key. The calendar uses UTC for the same instant. Directions use the supplied address as a Google Maps search.

## Development and verification

Use Node 24. No npm install is necessary.

- `npm run dev` runs a local-only server at http://127.0.0.1:1707 with SQLite under ignored `.local/`. It loads fictional data from [.env.example](.env.example) with optional overrides in ignored `.env.local`. Restart to rebuild after edits. The Vercel function never uses this development database.
- `npm run build` copies only public assets and validates runtime event settings for production.
- `npm test` checks validation, privacy, edits, failure handling, the Redis protocol with mocked HTTP responses, maps and calendar.
- With the demo values and dev server running, install Python Playwright and Chrome and run `python tests/browser.py` to exercise layouts, story, motion preferences, swipe, keyboard activation, offline retry and RSVP edits. Screenshots are written to `test-results/`.

## Editorial and assets

The 12 artifacts in [public/content.js](public/content.js) reference memes circulating in 2026. They do not claim a 2026 origin. Five files are drawn once per page, including two from the additional India selection. The archive always has the full set.

- [Google India’s Year in Search](https://trends.withgoogle.com/year-in-search/2026/in/), [India Today](https://www.indiatoday.in/trending-news/story/what-were-indias-biggest-meme-obsessions-in-2026-googles-top-10-list-has-the-answer-3057526-2026-12-09) and [Hindustan Times](https://www.hindustantimes.com/trending/top-5-memes-in-india-in-2026-santy-sharma-iphone-joke-varun-dhawans-grins-67-and-more-101796896769591.html) informed the penguin, asymmetric smile, Santy Sharma iPhone, Jaldi the Late, Ravi Kishan and 6–7 references.
- The host’s FSD supplied the reset, Punch, Fruit Love Island, Jimothy, Jupiter and Pord prompts. The diagnostic jokes are original. No meme clips or celebrity images are hosted.
- Original pixel lettering, SVG sprites, generated Mumbai nightscape and a subset of DM Mono under the [SIL Open Font License](public/OFL.txt).
