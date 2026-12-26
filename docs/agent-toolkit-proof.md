# Agent Toolkit proof — RelayDesk

RelayDesk was built with an AI coding agent using the **AWS Agent Toolkit
Amplify skill**, as required by the AWS Amplify Your Ideas challenge.

## Skill installation

The skill was installed into this project with the official alternative
command from the Agent Toolkit:

```bash
npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify -y
```

Result (2026-12-20): `✓ aws-amplify (copied)` →
`.agents/skills/aws-amplify/` (git-ignored install artifact; `SKILL.md`, metadata version "3", plus
`references/`). The AWS CLI route (`aws agent-toolkit add-skill
--skill-name aws-amplify`, AWS CLI 2.44.4) was also attempted; the CLI could
not reach its network proxy in the build environment, so the `npx skills`
route — the other documented install path — was used.

## How the skill shaped the build

- **Gen 3 detection:** the project root contains `amplify.jsonc`, so per the
  skill this is Amplify Gen 3; all deploy/build config follows Gen 3
  conventions (`deploy.install` / `deploy.build` / `output_directory`),
  never mixed with Gen 2 (`ampx`) commands.
- **Frontend-only first:** `aws amplifygen3 local init` generated
  `amplify.jsonc` with the backend block commented out. The demo ships as a
  static React + Vite app on Amplify Hosting (Basic free tier), so judges
  get a public URL with zero login friction; the backend (Postgres + auth +
  Data API) is the documented next step, enabled via
  `aws amplifygen3 local init --type fullstack`.
- **Git-connected deploys:** the Amplify app is connected to this GitHub
  repository; pushes to `main` redeploy production automatically. URLs are
  taken from the console/CLI output, never templated.
- **Local build before deploy:** `npm test` (classifier unit tests) and
  `npm run build` run locally before every push, per the skill's
  recommendation.
- **Secrets hygiene:** no secrets in code or committed files; `.env*`,
  `.secrets/`-style material and generated backend outputs are git-ignored.

## Live deployment

- Production: https://relaydesk.amplify.app (Amplify Hosting, Basic free
  tier, $0/month)
- Repository: https://github.com/toaster-vip/relaydesk
