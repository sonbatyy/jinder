# jinder

Swipe based job matching. Candidates build one rich professional profile. Every open
position gets its **own role account** and receives only the candidates who fit it,
ranked with an explainable score the recruiter can always override. Mutual interest
opens an in app chat, which the hiring team can escalate to a call or a meeting.

**Phase 1 (this build).** The whole loop end to end: profiles, CV import, matching,
swipe on both sides, mutual match, chat, scheduling. Plus company RBAC, the recruiter
dashboard, the consent and transparency layer, and the full public site.

---

## Running it

```bash
npm install
npm run db:up      # Postgres 16 in Docker on 5433
npm run db:migrate # apply the schema
npm run db:seed    # demo company, 8 candidates, 5 roles, a live match
npm run db:accounts # one login per role: owner, lead, manager, observer, candidate
npm run db:fake -- 120 # a crowd of test candidates to fill the queues
npm run dev        # http://localhost:3002
```

Requires Node 20 or newer, and Docker. No API keys: every external service is stubbed
or local.

```bash
npm test           # matching engine tests, node:test via tsx
npm run typecheck  # tsc --noEmit
```

### Demo accounts

```bash
npm run db:accounts   # one login per kind of person, safe to re-run
```

Every one of these signs in with the password `admin`:

| Sign in as | Who | What it is for |
| --- | --- | --- |
| `owner` | Owner of Northwind, on Growth | Billing, seats, the team, everything |
| `lead` | Hiring lead at Northwind | Everything except billing |
| `manager` | Hiring manager at Northwind | Works roles and candidates, cannot touch the team |
| `observer` | Observer at Northwind | Can look, cannot act. Open billing to see a denied page |
| `freeowner` | Owner of Harbour Lane, on Free | One open role and one seat, so the plan caps are visible |
| `candidate` | Noor Bakri, frontend engineer | A candidate who is actively looking |
| `admin1` | Jordan Reyes, owner of Northwind | The original recruiter login |
| `admin2` | Amina Haddad, boosted | The original candidate login, already matched with a live chat |

Login accepts a username or an email. Signup still requires a real email address,
and a password that clears the policy in `src/lib/password.ts`.

### A crowd to test against

```bash
npm run db:fake -- 120   # deterministic, additive, safe to re-run
```

Generates candidates across twelve disciplines, every seniority, cities from
the whole list, with a spread of availability, salary bands, work types and
strength scores. Roughly one in five is deliberately thin, so the strength
meter and the below the bar toggle have something to act on, one in eight is
confidential and one in seven is boosted. They sign in as `tester001` upwards
on `password123`.

The rest of the seed is the supporting cast, still on `password123`: seven more
candidates at `@example.com`, `recruiter@northwind.com`,
`viewer@northwind.com`, and `admin@jinder.app` for the platform admin.

---

## Pages

**Public.** Landing, For candidates, For companies, Pricing, Help centre, Contact,
signup and login. The two audience pages spell out what each side gets, the role each
side plays in a match, and what the product will never do with their data.

**Candidate.** Onboarding with CV import, profile editor with a strength meter,
discover deck, matches, chat, referrals, settings.

**Company.** Dashboard, role accounts, per role ranked queue, pipeline, browse and
search, matches and chat, team and permissions, analytics, billing and seats, settings.

**Admin.** Platform overview, verification queue, reports, contact inbox.

---

## How it fits together

```
src/
  app/
    (auth)/            signup (candidate or company), login
    for-candidates/    what a candidate account gives you
    for-companies/     role accounts, the queue, permissions, pricing
    help/              searchable help centre and FAQ
    contact/           contact form, stored and readable in admin
    candidate/         onboarding, profile, discover, matches, referrals, settings
    company/           dashboard, roles, queue, pipeline, browse, matches,
                       team, analytics, billing, settings
    admin/             verification, reports, contact inbox, overview
    api/stream         server sent events for chat and match push
    api/me/export      data export
  lib/
    matching/          the engine, see below
    cv/                swappable CV parsers (heuristic default, Anthropic optional)
    auth.ts rbac.ts    sessions and server side permissions
    permissions.ts     the permission matrix (client safe, no database)
    queries.ts         Prisma to engine adapters, confidential mode masking
    swipe.ts           swipe, mutual match, conversation
```

### The matching engine

`lib/matching/engine.ts` is pure. Plain inputs in, a scored breakdown out, no Prisma
and no I/O. Six weighted dimensions summing to 100:

| Dimension | Weight | What it looks at |
| --- | --- | --- |
| Skills | 45 | Requirement overlap. Must haves count double, level shortfalls scale down |
| Experience | 15 | Years against the minimum, with overlapping jobs counted once |
| Seniority | 15 | Band distance: exact, one off, two off |
| Location and work style | 12 | Remote, hybrid or on site compatibility, plus city match |
| Compensation | 8 | Expectation against the band, with a soft 15 percent tolerance |
| Languages | 5 | Required languages the candidate speaks |

Every point is attributable. The UI renders the per dimension bar, the matched fields
and the gaps, on both sides of the match.

**Ranking is a separate step** (`lib/matching/ranking.ts`) so it can be switched off
without losing matching. With `FEATURE_RANKING=false` the queue falls back to a neutral
order and the disclosure copy changes to say so. Scores stay visible as context.

**Nobody is rejected automatically.** `eligible` only decides the *default* queue. One
toggle shows the full pool, and the recruiter can reorder by score, recency or profile
strength at any time.

### Confidential mode

While a candidate is confidential and not yet matched, their name, photo, employer
names, school names and links are withheld. Skills, seniority and history stay visible
so matching still works. Everything is revealed to the company the moment both sides
say yes. The masking lives in one function (`toPublicCandidate`), so there is no path
around it.

### RBAC

Four tiers: Owner, Admin, Recruiter, Viewer. Enforced server side in every action via
`requirePermission` and `requireOwnedRole`. The client only hides affordances. The full
matrix is rendered live on **Team and permissions** and on the public For companies
page, read straight from the definition.

### Real time

Server sent events (`/api/stream`), one connection per user, backed by an in process
event bus. Chosen over WebSockets because it needs no custom server, reconnects on its
own, and writes already go through server actions. For multi replica deployments, swap
the emitter in `lib/events.ts` for Redis pub/sub. Nothing else touches it.

### CV import

`CV_PARSER=heuristic` (default) is a regex and keyword parser that needs no key. Set
`CV_PARSER=anthropic` with an `ANTHROPIC_API_KEY` for LLM extraction against the same
interface. It falls back to the heuristic parser on any failure. Either way the
candidate reviews every field before anything is saved.

---

## Design

Tokens live at the top of `src/app/globals.css` and every colour in the app resolves
through one of them, so reskinning is a single file.

The colour hierarchy, in order: white is the background and carries the page,
pastel pink is secondary and fills every tinted surface (chips, badges, inputs,
hover states, card headers, the drawer), and teal is the single action colour on
every button, link and active underline.

Beyond those, four semantic tones (rose, teal, green, amber) carry sections,
categories and the map lines, so a page shows a spread of hues rather than two
opposed ones. That is deliberate: an even pink and blue pairing reads as a gender
binary, and colour coding people into two camps is the last thing a hiring
product should do. Rose is the brand mark, on the logo, the heart, and expressing
interest.

Contrast was measured rather than eyeballed. Ink on white is 13.8 to 1, muted type
is 5.7 to 1, white on the teal button is 6.3 to 1, and the rose carries white at
5.3 to 1.

The public pages are one continuous surface. No section paints its own background,
so the page reads as a single document and the spacing does the separating.

There is deliberately no dark theme. Both sibling sites run a single palette, and
a second one means maintaining two sets of contrast decisions for no gain.

---

## Configuration

| Variable | Default | Effect |
| --- | --- | --- |
| `DATABASE_URL` | local Docker | Postgres connection |
| `AUTH_SECRET` | dev value | JWT signing key, **replace in production** |
| `FEATURE_RANKING` | `true` | `false` switches off automated ordering, keeps matching |
| `FEATURE_CANDIDATE_BOOST` | `true` | `false` removes the paid boost entirely |
| `CV_PARSER` | `heuristic` | `anthropic` to use the LLM parser |

---

## Deliberately stubbed in Phase 1

These have data models, UI and audit trails, but no external integration yet:

- **Payments.** Plan and seat changes are recorded and audited, no card is charged.
  Stripe drops in behind `changePlan` and `changeSeats`.
- **Company verification.** The badge, domain field and admin queue exist. The DNS or
  email round trip does not.
- **Team invites** create the account with a temporary password shown once, instead of
  emailing a link.
- **Video calls** are proposed and scheduled as records, no provider is wired.
- **Email and SMS** notifications. The `Notification` record is written and pushed over
  SSE. Transports plug into `lib/notifications.ts`.
- **Contact form** messages are stored and readable in the admin inbox rather than
  emailed out.

## Planned: the recruiter hierarchy

Deliberately not built yet. The product currently ships **one recruiter
experience**, because the priority is making that simple and good before layering
access levels on top of it. The four RBAC tiers still exist in the code and are
still enforced, they are just not surfaced as a hierarchy.

The intended shape, for when it is time:

| Level | Own account | Can oversee |
| --- | --- | --- |
| Junior | Swipes, chats, works their own queue | Nothing. Sees only their own account |
| Senior | Same, plus the dashboard and roles | The accounts of their juniors |
| Manager | Same | Both seniors and juniors, including matches made |

"Oversee" means read access to another member's queue decisions, matches and
conversations, not the ability to act on their behalf. The audit log already
records who did what, so the read model is mostly there. What is missing is a
reporting relationship on `CompanyMember` (a nullable `managerId` pointing at
another member) and the query scoping that follows from it.

## Next

- Phase 2: real Stripe, verification, saved searches, calendar sync, richer analytics.
- Phase 3: video calls, moderation tooling, i18n and RTL (`dir` is already on `<html>`),
  OpenSearch once Postgres full text stops being enough.
