# RelayDesk / Relais

**Every lead gets a reply in their own language, within minutes.**

RelayDesk is a bilingual (English / French) lead follow-up inbox for small
businesses in Quebec and Atlantic Canada — plumbers, roofers, HVAC shops,
dentists, cleaners and other local services whose customers write in either
language, often after hours.

A lead that waits until morning is a lead lost to the competitor who answered
first. RelayDesk triages every incoming message the moment it arrives:
detects the language, scores the urgency, identifies the intent, and drafts a
reply **in the lead's own language** for the owner to approve and send.

Built for the **AWS Amplify Your Ideas** challenge (Commercial Potential
track). Deadline: 2027-01-15.

<!-- Screenshot placeholder: replace with a real capture before submission.
     Suggested shot: inbox list (left) + French urgent lead with drafted
     reply (right), stats bar visible.
![RelayDesk inbox](docs/screenshot.png)
-->
> 📸 **Screenshot:** _placeholder — add `docs/screenshot.png` (inbox + drafted
> French reply) before final submission._

## Features

- **Bilingual inbox (EN/FR)** — 12 realistic seed leads (mixed English/French,
  web form / Facebook / Google channels) so the full story works with no
  login and no setup.
- **Instant triage** — every lead is classified on arrival:
  - *Language:* English or French
  - *Urgency:* high / medium / low, with an SLA colour dot by age
    (green < 60 min, yellow < 4 h, red beyond)
  - *Intent:* emergency, quote, or general inquiry
- **Reply drafts in the lead's language** — a French lead never gets an
  English reply. Urgent leads get a "we'll call within the hour" draft;
  quote requests get a free-estimate draft.
- **Owner approval gate** — quote-type leads are flagged
  `needs owner approval` and counted in the stats bar; nothing is sent
  without a human click (**Approve & Send**).
- **Bilingual template library with a missing-translation guard** — templates
  missing a French version are flagged `⚠ traduction manquante` instead of
  silently falling back to English (Bill 96 context: French-first service in
  Quebec).
- **Simulate a new lead** — paste any message (try
  `Bonjour, fuite urgente…` or `Hi, need a quote…`) and inject it as a
  simulated webhook to prove classification happens live, not on a static
  page.
- **Stats at a glance** — leads today, how many en français, how many urgent
  (unreplied), how many awaiting approval, how many replied.
- **Filters + search** — All / Français / English / Urgent / Awaiting
  approval / Replied, plus free-text search over name, message and channel.
- **Explainable triage** — every lead shows the matched signals behind its
  classification (`fr:bonjour`, `urgent:fuite`, …), so the owner can audit
  why a lead was routed the way it was.
- **Editable bilingual templates** — edit EN/FR text inline and insert a
  template into the draft; insertion is blocked when the lead's language is
  missing, so a French customer can never receive the English version.
- **Live SLA clocks + activity log** — waiting times tick in real time;
  every sent reply is logged with its response time.
- **Persistence + CSV export** — demo state survives reloads
  (`localStorage`); one click exports all leads to CSV. "Reset demo"
  restores the seed data.

## How it works

The classifier (`src/classifier.js`) is **deterministic and rule-based**:
weighted EN/FR keyword scoring (plus a French diacritics signal), urgency and
intent keyword sets. That is a deliberate product choice for v1:

- **Zero running cost** — no external AI API, no per-message fees.
- **Explainable** — every classification can be traced to matched keywords;
  scores are returned alongside the verdict.
- **Private by construction** — lead messages never leave the browser in
  this demo build.
- **AI-ready slot** — `classify(text)` / `draftReply(lead, classification)`
  are pure functions behind a stable interface, so a model-backed
  classifier (e.g. Amazon Bedrock) can replace the rules later without
  touching the UI.

Unit tests for the classifier live in `src/classifier.test.js` (8 tests:
French urgent leak, English quote + approval flag, French reply language,
English emergency, signal explainability, French quote routing, plain
inquiry, and a sweep over all seed leads).

Built with an AI coding agent using the AWS Agent Toolkit Amplify skill —
see [`docs/agent-toolkit-proof.md`](docs/agent-toolkit-proof.md).

### Project layout

```
index.html              entry page
src/main.jsx            inbox UI (React)
src/classifier.js       language / urgency / intent rules + reply drafts
src/classifier.test.js  node:test unit tests
src/seed.js             12 seed leads + bilingual templates
src/style.css           styles
amplify.jsonc           Amplify Hosting build config
```

## Run locally

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev        # Vite dev server, http://localhost:5173
npm test           # classifier unit tests (node --test)
npm run build      # production build into dist/
```

No environment variables, API keys, or accounts are needed — the demo is
fully self-contained.

## Deploy on AWS Amplify Hosting

RelayDesk is a static React + Vite app, so it deploys on **Amplify Hosting**
with no backend to provision.

**Option A — connect the GitHub repo (recommended):**

1. Push this repository to GitHub.
2. In the AWS Console, open **Amplify → Create new app → Host web app** and
   connect the GitHub repository and branch (`main`).
3. Amplify auto-detects the framework. Confirm the build settings:
   - Install: `npm ci`
   - Build: `npm run build`
   - Output directory: `dist`
   (These are already declared in `amplify.jsonc`.)
4. Deploy. Every push to `main` redeploys automatically; pull requests can
   get preview URLs.

**Option B — manual deploy:** run `npm run build`, zip the contents of
`dist/`, and use **Amplify → Deploy without Git** (drag-and-drop) in the
console.

No environment variables are required for the current build. If a backend
(auth / data / functions) is added later via Amplify Gen 2, its generated
outputs (`amplify_outputs.json`) are git-ignored by default — see
`.gitignore`.

## Running cost: $0 on the free tier

| Item | Cost |
|---|---|
| Amplify Hosting (build minutes + hosting + data transfer, free-tier allowances) | $0 |
| Classifier | $0 — runs client-side, no AI API calls |
| Database / auth | $0 — none in the demo build |
| Domain | $0 — default `*.amplifyapp.com` URL |
| **Total** | **$0 / month** within free-tier limits |

The app is a small static bundle, so build minutes and data transfer for a
demo / early-customer workload stay well inside Amplify Hosting's free-tier
allowances. Costs only appear if traffic outgrows the free tier — at which
point the business has paying customers to cover it.

## Roadmap

- Real channel intake (web-form webhook, Facebook Lead Ads, Google Business
  Profile messages) replacing the simulator.
- Amplify Gen 2 backend: auth, per-business lead storage, template sync.
- Optional model-backed classification/drafting behind the existing
  `classify()` interface, with the rule engine as fallback.
- SMS/email sending with owner approval, SLA breach alerts.
- Pricing sketch: flat monthly per location — cheaper than one lost job.

## License

MIT. Seed lead names and messages are fictional demo data.
