# Developer Portfolio — Design

Linear project: [Developer Portfolio (P-STO-1)](https://linear.app/stormin-studio/project/developer-portfolio-c1ee9372b90c/overview)
Milestone: Portfolio MVP, target 2026-12-13. Issues STO-30 … STO-37.

## Intent

Week one of a four-week Elixir Engineering Sprint (starts 2026-12-07). The
portfolio is both the deliverable and the evidence of learning: working
software, documented trade-offs, and an author who can explain every part
of it without leaning on generated code.

It showcases real, verified Elixir work: ElixirSV, Nerves Weather Station,
Dungeon Telemetry. It is linked from the author's main website.

## Goals

- Phoenix LiveView site, no database, deployed publicly over HTTPS.
- Subtle animated Three.js hero, driven by a LiveView hook; the browser owns
  the render loop.
- Project gallery with technology filters, built in LiveView.
- Case-study content for the three projects with real screenshots and links.
- LiveView tests and GitHub Actions CI (tests + asset build).
- Responsive (mobile + desktop), keyboard navigable.

## Non-goals

- CMS, admin UI, database, contact form, blog, analytics.
- Heavy 3D scenes or interactive 3D; the hero is decoration.
- Multi-language support.

## Anti-goals (failure even if it "works")

- Code the author can't explain line by line in the pairing-owned parts
  (STO-33 hook, STO-34 filters).
- Fabricated or unverified project claims, placeholder screenshots shipped
  as real, or dead links.
- Content that is unreadable or hidden without WebGL, or that animates
  despite `prefers-reduced-motion`.

## Working mode: pairing

| Ticket | Owner |
|---|---|
| STO-30 init app | Claude writes, explains |
| STO-31 visual identity | Author decides; Claude produces mockups |
| STO-32 layout & navigation | Claude drafts; author reworks |
| STO-33 Three.js hero hook | **Author writes**; Claude guides/reviews |
| STO-34 gallery & filters | **Author writes**; Claude guides/reviews |
| STO-35 project content | Author supplies facts/screenshots/links; Claude helps with copy |
| STO-36 tests & CI | Claude sets up CI; author writes filter tests |
| STO-37 deploy | Claude sets up; author creates Fly.io account (`fly auth signup`) |

Plans for author-owned tickets are written as guided steps (what to build,
which APIs to look at, how to verify) rather than finished code.

## Approaches considered (project data)

1. **Plain Elixir module of structs — chosen.** `Portfolio.Projects.all/0`
   returns a list of `%Portfolio.Projects.Project{}`; filters are pure
   functions over that list. No dependencies, trivially testable, fully
   explainable. Long prose in Elixir strings is the cost.
2. Markdown + NimblePublisher. Nicer authoring, but adds a library and
   compile-time concepts that compete with the week's learning focus. Easy
   migration later; filters wouldn't change.
3. Ecto + database. Rejected: contradicts STO-30 ("without Ecto") and adds
   infrastructure for three static records.

## Decided parts of the how

- **App:** Phoenix 1.8 (`phx_new` 1.8.17 installed), Elixir 1.18 / OTP 27.
  Generated with `--no-ecto --no-mailer`. Default Tailwind + esbuild
  pipeline.
- **Three.js:** installed via `npm install three --prefix assets`; add
  `cmd --cd assets npm ci` to `assets.build` and `assets.deploy` aliases so
  CI and the release build install it.
- **Hero hook:** `phx-hook` on a container marked `phx-update="ignore"`.
  `mounted` creates renderer/scene and starts `requestAnimationFrame`;
  `destroyed` cancels the loop, removes listeners and disposes
  geometry/materials/renderer. Resize via `ResizeObserver`. If
  `prefers-reduced-motion: reduce`, render one static frame (no loop). If
  WebGL is unavailable, don't create a canvas; the hero's HTML/CSS
  background stands on its own. The hero text is ordinary HTML, never drawn
  in the canvas.
- **Gallery:** project cards rendered from `Portfolio.Projects`; filter
  state lives in URL params (`handle_params`) so filtered views are
  linkable and back-button friendly. Filter controls are real buttons/links
  with `aria-pressed`/visible focus. Each project has a case-study route.
- **Content:** only the three named projects ship. Any other example is
  left out unless the author verifies it.
- **CI:** GitHub Actions running `mix deps.get`, `mix compile
  --warnings-as-errors`, `mix format --check-formatted`, `mix test`, and
  `mix assets.build`.
- **Hosting:** Fly.io via `mix phx.gen.release --docker` + `fly launch`.
  Subdomain of the main site if practical (DNS step done by author).
- **Repo:** git in this directory, pushed to the author's GitHub
  (`gh` is authenticated). README covers setup, architecture notes, and the
  live URL.

## Claude's calls (after builder check — author may override)

- **Filters:** single-select. Tag list derived from the projects' tags,
  excluding tags present on every project (e.g. "Elixir" filters nothing).
  URL `/?tech=nerves`; no param = all. An empty result shows a message and
  a "show all" link (defensive; can't happen with derived tags).
- **Routes:** one-page home (`/`) — hero, about, gallery, contact links —
  in one LiveView that owns `handle_params`. Case studies at
  `/projects/:slug`. The hero container is `phx-update="ignore"` so
  filter patches never touch the canvas.
- **Order:** STO-31 (visual identity) happens on day 1, before the author
  starts the STO-33 hook, so the hook is built against the real concept.
- **Unverified content:** ships with however many projects are verified by
  the deadline; nothing in code assumes three. Deploy (STO-37) isn't blocked
  by STO-35 — content can land after the first deploy.

## Author's answers

- **Case studies are short:** one paragraph + screenshots + links + tags.
  `%Project{}` fields: `slug`, `name`, `summary`, `tags`, `repo_url`,
  `demo_url` (optional), `screenshots` (list of `%{src, alt}`). Option 1
  (Elixir module) stays a good fit.
- **Dark only.** STO-30 removes the generator's theme toggle and the light
  theme; one palette.
- **Experience:** some LiveView, no stated Three.js. STO-34 guidance gives
  pointers (`handle_params`, `push_patch`, `aria-pressed`); STO-33 guidance
  explains from scratch — scene/camera/renderer, `requestAnimationFrame`,
  resize, GPU disposal, hook lifecycle.

## Visual identity (STO-31) — decided 2026-12-06: "A · Terminal Night"

Mockups: https://claude.ai/artifact/1K9i8f1X76Aa1zRpHX1Fko (B and C were
the alternatives).

- **Type:** JetBrains Mono for headings and labels, Inter for body and UI
  (Google Fonts).
- **Palette:** page `#0B0D12`, card `#10131A`, raised `#171B24`, text
  `#E6E8EE`, muted text `#A9B0BE`, accent Elixir purple `#A78BFA`, link/tag
  `#C4B5FD`, hairline `#262B36`, control border `#5C6478`. All text pairs
  ≥ 7:1; control borders ≥ 3:1.
- **Hero:** slow-rotating wireframe icosahedron in accent purple, right of
  the headline on desktop, above it on mobile. Headline/CTA are HTML.
- **Sections:** nav (About, Projects, Contact) → hero → about → projects
  (filter chips + 3-column cards, 1 column on mobile) → contact.
- Logo wordmark `norman.ex`.

## Left to the builder

File/module naming beyond the above, exact test cases outside the filter
tests, Dockerfile tweaks, README structure, CI caching.

## Dependencies on the author

- Fly.io account (before STO-37).
- For each project: repo URL, live/demo URL if any, 2–3 real screenshots,
  one-paragraph summary, tech tags (before STO-35).
- GitHub repo name/visibility (before first push).
- Main-site link and subdomain DNS (STO-37).
