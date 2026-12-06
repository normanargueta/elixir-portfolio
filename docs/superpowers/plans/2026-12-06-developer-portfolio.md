# Developer Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a dark, responsive Phoenix LiveView portfolio with a Three.js hero, a filterable project gallery and case-study pages, tested in CI and deployed on Fly.io, by 2026-12-13.

**Architecture:** One Phoenix 1.8 app, no database. Project data is a plain Elixir module of structs; filtering is pure functions over that list. `HomeLive` (`/`) holds hero, about, gallery and contact sections and owns filter state through URL params; `ProjectLive` (`/projects/:slug`) renders a case study. The hero is a LiveView JS hook on a `phx-update="ignore"` container; the browser owns the render loop.

**Tech Stack:** Elixir 1.18 / OTP 27, Phoenix 1.8 (`phx_new` 1.8.17), LiveView, Tailwind + daisyUI (generator defaults), esbuild, Three.js via npm, GitHub Actions, Fly.io.

**Spec:** `docs/superpowers/specs/2026-12-06-developer-portfolio-design.md`

## Pairing legend

Each task is tagged with its owner. **[Claude]** tasks are implemented directly. **[Author]** tasks are written by the author; Claude explains, points to docs and reviews, but does not write the implementation. **[Author decides]** means Claude produces options and the author picks.

## Global Constraints

- App name `portfolio`, modules `Portfolio` / `PortfolioWeb`. Generated with `--no-ecto --no-mailer`.
- Dark theme only; no theme toggle, no light theme.
- Only verified projects ship: no placeholder screenshots, invented features or dead links. Nothing in code assumes exactly three projects.
- All content readable and navigable without WebGL and without JavaScript animation.
- `prefers-reduced-motion: reduce` → hero renders one static frame, no loop.
- Never convert URL params to atoms.
- CI must pass: `mix compile --warnings-as-errors`, `mix format --check-formatted`, `mix test`, `mix assets.build`.

## Review Focus

1. **Unknown `?tech=` value** (typo, stale link, `?tech=<script>`) → page renders all projects, no filter shown as selected, no crash. Test in Task 5.
2. **Unknown slug** (`/projects/nope`) → 404 page, not a 500. Test in Task 5.
3. **Navigating home → case study → back** repeatedly → hook `destroyed` releases the WebGL context; no growing context count or "Too many active WebGL contexts" warning. Manual check in Task 6.
4. **WebGL unavailable or reduced motion** → hero headline and CTA visible, no console errors, no canvas (no-WebGL) / no animation (reduced motion). Manual check in Task 6.
5. **Project with no `demo_url` and no screenshots** → card and case study render without an empty link or broken image. Test in Task 5.

---

### Task 1: Initialize Phoenix app, dark-only theme, README (STO-30) [Claude]

**Files:**
- Create: whole generated app in repo root (`mix.exs`, `lib/`, `assets/`, `test/`, `config/`)
- Modify: `assets/css/app.css` (daisyUI theme blocks), `lib/portfolio_web/components/layouts.ex` (remove `theme_toggle/1`), `lib/portfolio_web/components/layouts/root.html.heex` (remove theme-switching script, set `data-theme="dark"` on `<html>`)
- Create: `README.md`, `.gitignore` (generated)

**Interfaces:**
- Produces: `PortfolioWeb.Layouts.app/1` (function component taking `flash`), router scope `/` with `live "/", HomeLive` placeholder replaced in Task 4.

- [ ] **Step 1:** `git init` in repo root; commit the existing `docs/` (spec + this plan).
- [ ] **Step 2:** Generate into the current directory: `mix phx.new . --app portfolio --module Portfolio --no-ecto --no-mailer` (answer `Y` to the existing-directory prompt and to fetching deps).
- [ ] **Step 3:** Run `mix test` → all generated tests PASS. Run `mix phx.server`, open `http://localhost:4000` → generated homepage renders.
- [ ] **Step 4:** Remove the light theme: delete the light daisyUI theme block in `app.css`, mark the dark theme as default, remove `theme_toggle` and its usage, remove the theme script in `root.html.heex`, hard-set `data-theme="dark"`.
- [ ] **Step 5:** Run `mix test` and `mix compile --warnings-as-errors` → PASS, no warnings. Homepage renders dark.
- [ ] **Step 6:** README: what it is, prerequisites (Elixir 1.18, OTP 27, Node 22), `mix setup`, `mix phx.server`, `mix test`, link to the spec. Leave a "Live demo" heading for Task 9.
- [ ] **Step 7:** Create GitHub repo with `gh repo create` (ask the author for name/visibility first), push.
- [ ] **Step 8:** Commit `chore: generate Phoenix app, dark theme only (STO-30)`.

### Task 2: GitHub Actions CI (STO-36, CI part) [Claude]

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1:** Workflow on `push` and `pull_request`: `erlef/setup-beam` with Elixir 1.18 / OTP 27, Node 22 via `actions/setup-node`, cache `deps` and `_build` keyed on `mix.lock`; steps `mix deps.get`, `mix compile --warnings-as-errors`, `mix format --check-formatted`, `mix test`, `mix assets.build`.
- [ ] **Step 2:** Push; `gh run watch` → workflow green.
- [ ] **Step 3:** Commit `ci: add GitHub Actions workflow (STO-36)`.

### Task 3: Visual identity (STO-31) [Author decides]

**Files:**
- Modify: `assets/css/app.css` (dark daisyUI theme colors, font import)
- Modify: `docs/superpowers/specs/2026-12-06-developer-portfolio-design.md` (record choices under "Open and owned by STO-31")

- [ ] **Step 1:** Claude produces 2–3 mockups (desktop + mobile) of the one-page layout: hero, about, gallery, contact; each with a typography pairing, a dark palette and a hero concept described in Three.js terms (e.g. "slow-rotating low-poly wireframe icosahedron, accent color, behind the headline").
- [ ] **Step 2:** Author picks; record typography, palette (hex values), hero concept and section order in the spec.
- [ ] **Step 3:** Apply palette to the dark theme block in `app.css` and load fonts. Check text/background contrast ≥ 4.5:1 for body text.
- [ ] **Step 4:** `mix test` PASS; commit `style: apply portfolio visual identity (STO-31)`.

### Task 4: Project data, layout and navigation (STO-32) [Claude drafts, Author reworks]

**Files:**
- Create: `lib/portfolio/projects/project.ex`, `lib/portfolio/projects.ex`
- Create: `lib/portfolio_web/live/home_live.ex`
- Modify: `lib/portfolio_web/components/layouts.ex` (header nav, skip link, footer), `lib/portfolio_web/router.ex` (`live "/", HomeLive`; remove `PageController` route), delete `PageController` + its test/templates
- Test: `test/portfolio_web/live/home_live_test.exs`

**Interfaces:**
- Produces:
  - `%Portfolio.Projects.Project{slug: String.t(), name: String.t(), summary: String.t(), tags: [String.t()], repo_url: String.t() | nil, demo_url: String.t() | nil, screenshots: [%{src: String.t(), alt: String.t()}]}` with `@enforce_keys [:slug, :name, :summary, :tags]`, defaults `screenshots: []`.
  - `Portfolio.Projects.all() :: [Project.t()]` — returns `Application.get_env(:portfolio, :projects, @projects)` (the env key exists only so tests can swap in fixtures); `@projects` is initially `[]` (content arrives in Task 7).
  - `Portfolio.Projects.get_by_slug(String.t()) :: Project.t() | nil`.
  - `HomeLive` section ids: `hero`, `about`, `projects`, `contact`.

- [ ] **Step 1: Write failing tests** in `home_live_test.exs`:
  - `"renders all sections"` — `{:ok, _view, html} = live(conn, ~p"/")`; assert html contains `id="hero"`, `id="about"`, `id="projects"`, `id="contact"`.
  - `"has a skip link to main content"` — assert html contains `href="#main"` and an element with `id="main"`.
  - `"nav links target sections"` — assert html contains `href="#about"`, `href="#projects"`, `href="#contact"`.
- [ ] **Step 2:** `mix test test/portfolio_web/live/home_live_test.exs` → FAIL (route/LiveView missing).
- [ ] **Step 3:** Implement struct, `Projects.all/0`, `Projects.get_by_slug/1`, `HomeLive` (sections, using copy the author provides for about/contact), layout header with nav + mobile menu (disclosure button with `aria-expanded`, toggled with `Phoenix.LiveView.JS`), footer, skip link as first focusable element, visible focus styles.
- [ ] **Step 4:** Tests PASS. Manual: tab through the page from the address bar — skip link appears first, every nav item reachable, menu opens with Enter/Space on mobile width (375px).
- [ ] **Step 5:** Commit `feat: layout, navigation and project data module (STO-32)`.
- [ ] **Step 6 [Author]:** Rework the layout/markup until you can explain every component and class choice; Claude reviews.

### Task 5: Gallery, filters and case-study pages (STO-34 + STO-36 filter tests) [Author]

Guidance level: pointers (author has LiveView experience). Docs to read: `Phoenix.LiveView.handle_params/3`, `push_patch/2`, `Phoenix.LiveViewTest.element/3`, `render_click/1`, `assert_patch/2`.

**Files:**
- Modify: `lib/portfolio/projects.ex`
- Create: `lib/portfolio_web/components/project_components.ex` (`project_card/1`, `tag_filter/1`)
- Modify: `lib/portfolio_web/live/home_live.ex`
- Create: `lib/portfolio_web/live/project_live.ex`; route `live "/projects/:slug", ProjectLive`
- Test: `test/portfolio/projects_test.exs`, `test/portfolio_web/live/home_live_test.exs`, `test/portfolio_web/live/project_live_test.exs`

**Interfaces:**
- Consumes: `Project` struct, `Projects.all/0`, `Projects.get_by_slug/1` (Task 4).
- Produces:
  - `Projects.filter_tags([Project.t()]) :: [String.t()]` — unique tags, sorted, excluding any tag present on every project.
  - `Projects.filter([Project.t()], String.t() | nil) :: [Project.t()]` — `nil` → all; otherwise projects whose `tags` include the tag (exact, case-sensitive).
  - `HomeLive` reads `params["tech"]`; if not in `filter_tags(Projects.all())`, treats it as `nil`. Filter controls are `<button phx-click="filter" phx-value-tech=...>` with `aria-pressed`; `handle_event("filter", ...)` does `push_patch(to: ~p"/?tech=#{tag}")`; an "All" button patches to `~p"/"`.
  - Test fixtures: `test/support/fixtures/projects_fixtures.ex` → `Portfolio.ProjectsFixtures.list/0` returning projects A–D below. LiveView tests swap them in with `Application.put_env(:portfolio, :projects, list())` in `setup`, restored `on_exit`; those test modules run `async: false`.

- [ ] **Step 1: Write failing unit tests** in `projects_test.exs`, using fixtures A (`tags: ["Elixir", "Nerves"]`), B (`tags: ["Elixir", "LiveView"]`), C (`tags: ["Elixir", "Telemetry", "LiveView"]`):
  - `filter_tags([a, b, c]) == ["LiveView", "Nerves", "Telemetry"]` (Elixir excluded).
  - `filter_tags([a]) == []`; `filter_tags([]) == []`.
  - `filter([a, b, c], nil) == [a, b, c]`; `filter([a, b, c], "LiveView") == [b, c]`; `filter([a, b, c], "liveview") == []`.
- [ ] **Step 2:** Run → FAIL. Implement both functions. Run → PASS.
- [ ] **Step 3: Write failing LiveView tests** in `home_live_test.exs` (fixtures via `put_env`):
  - `"clicking a tag filters and patches the URL"` — click `button[phx-value-tech=Nerves]`; `assert_patch(view, ~p"/?tech=Nerves")`; card for A present, B and C absent; that button has `aria-pressed="true"`.
  - `"loading ?tech=LiveView shows only matching projects"`.
  - `"unknown tech param shows all projects"` — `live(conn, ~p"/?tech=<script>")` renders A, B, C; no button has `aria-pressed="true"` except "All". *(Review Focus 1)*
  - `"All button clears the filter"` — from `?tech=Nerves`, click All, `assert_patch(view, ~p"/")`.
  - `"card without demo_url or screenshots renders no empty link or img"` — fixture D with `demo_url: nil, screenshots: []`; assert no `<img` inside D's card and no "Live demo" link. *(Review Focus 5)*
- [ ] **Step 4:** Run → FAIL. Implement `tag_filter/1`, `project_card/1` (name, summary, tags, repo/demo links only when present, first screenshot with `alt` if any, link to `/projects/:slug`), `HomeLive.handle_params/3` and `handle_event("filter", ...)`. Run → PASS.
- [ ] **Step 5: Write failing tests** in `project_live_test.exs`:
  - `"renders a case study"` — `/projects/a-slug` shows name, summary, all screenshots with alt text, repo link.
  - `"unknown slug is a 404"` — `assert_raise PortfolioWeb.NotFoundError` (define `defexception [message: "not found", plug_status: 404]`) when visiting `/projects/nope`. *(Review Focus 2)*
- [ ] **Step 6:** Implement `ProjectLive` (`mount` looks up slug, raises `NotFoundError` on `nil`; page title = project name; "Back to projects" link to `~p"/#projects"`). Run → PASS.
- [ ] **Step 7:** `mix test`, `mix format`, keyboard check of filter buttons (Tab/Enter/Space, visible focus). Commit `feat: project gallery, filters and case studies (STO-34)`.
- [ ] **Step 8:** Author explains `handle_params` vs `handle_event`, why URL params hold filter state, and why unknown params become `nil`; Claude reviews.

### Task 6: Three.js hero hook (STO-33) [Author]

Guidance level: from scratch. Claude explains before each step: scene/camera/renderer, the render loop with `requestAnimationFrame`, device pixel ratio, `ResizeObserver`, why GPU resources must be disposed, the LiveView hook lifecycle (`mounted`, `destroyed`) and why `phx-update="ignore"` protects the canvas from patches.

**Files:**
- Modify: `assets/package.json` (created by `npm install three --prefix assets`), `mix.exs` (`assets.build`/`assets.deploy` aliases gain `"cmd --cd assets npm ci"` first)
- Create: `assets/js/hooks/hero.js` (exports `Hero`)
- Modify: `assets/js/app.js` (register `Hero` in `hooks`), `HomeLive` hero section
- Modify: `.github/workflows/ci.yml` only if `npm ci` needs a cache step

**Interfaces:**
- Produces: hero markup `<div id="hero-canvas" phx-hook="Hero" phx-update="ignore" aria-hidden="true"></div>` behind the hero headline; headline/CTA are normal HTML.
- `Hero` hook contract: `mounted()` — if no WebGL (`WebGLRenderingContext` absent or `canvas.getContext("webgl2")` fails) return without creating anything; else build scene per STO-31 concept; if `matchMedia("(prefers-reduced-motion: reduce)").matches` render once, otherwise start the loop. Also listen for `change` on that media query. `destroyed()` — `cancelAnimationFrame`, disconnect `ResizeObserver`, remove media-query listener, dispose geometries/materials, `renderer.dispose()`, `renderer.forceContextLoss()`.

- [ ] **Step 1:** `npm install three --prefix assets`; update aliases; `mix assets.build` → succeeds.
- [ ] **Step 2:** Static scene: renderer sized to the container, one mesh, one render. Verify in browser: mesh visible behind headline, headline still selectable text.
- [ ] **Step 3:** Render loop + subtle motion; `ResizeObserver` updating renderer size and camera aspect. Verify: resize window and rotate mobile emulation — no stretching, no blur (pixel ratio capped at 2).
- [ ] **Step 4:** Reduced motion: enable "Emulate prefers-reduced-motion: reduce" in DevTools → one static frame, no rAF running (Performance panel idle). *(Review Focus 4)*
- [ ] **Step 5:** No WebGL: launch Chrome with `--disable-webgl` (or DevTools → Rendering → disable WebGL) → no canvas, headline and CTA visible, console clean. *(Review Focus 4)*
- [ ] **Step 6:** Teardown: navigate home → case study → back 20 times via in-app links → no "Too many active WebGL contexts" warning; DevTools Memory doesn't grow steadily. *(Review Focus 3)*
- [ ] **Step 7:** `mix test` and `mix assets.build` PASS; push and confirm CI green. Commit `feat: Three.js hero hook with reduced-motion and WebGL fallback (STO-33)`.
- [ ] **Step 8:** Author explains why the browser owns the loop, what `phx-update="ignore"` prevents, and what leaks without `destroyed`; Claude reviews.

### Task 7: Project content (STO-35) [Author supplies, Claude helps with copy]

**Files:**
- Modify: `lib/portfolio/projects.ex` (`@projects`)
- Create: `priv/static/images/projects/<slug>/*.png|webp`

- [ ] **Step 1:** For each of ElixirSV, Nerves Weather Station, Dungeon Telemetry, author provides: one-paragraph summary of what it actually does, tags, repo URL, demo URL if one exists, 2–3 real screenshots. Projects missing verified facts are left out.
- [ ] **Step 2:** Claude checks every URL (`curl -sI` → 200 or redirect to 200) and that screenshot files exist and are under ~300 KB (convert to WebP if larger). Author writes alt text describing what each screenshot shows.
- [ ] **Step 3:** Add entries to `@projects`. Add test `"every published project has valid fields"` in `projects_test.exs`: for each `Projects.all/0` entry, slug matches `~r/^[a-z0-9-]+$/`, slugs unique, every screenshot `src` exists under `priv/static`, every screenshot has non-empty `alt`.
- [ ] **Step 4:** `mix test` PASS; visual check of home and each case study at 375px and 1440px. Commit `content: add verified project case studies (STO-35)`.

### Task 8: Fly.io deploy (STO-37) [Claude; author creates account]

**Files:**
- Create: `Dockerfile`, `.dockerignore`, `rel/` (via `mix phx.gen.release --docker`), `fly.toml` (via `fly launch`)
- Modify: `README.md` (live URL, deploy notes)

- [ ] **Step 1 [Author]:** `fly auth signup` (or `fly auth login`); confirm with `fly auth whoami`.
- [ ] **Step 2:** `mix phx.gen.release --docker`. Add Node + npm to the Dockerfile build stage before `mix assets.deploy` (needed for `npm ci` / Three.js). `docker build .` locally → succeeds.
- [ ] **Step 3:** `fly launch --no-deploy` (no Postgres, smallest VM, region near the author); set `SECRET_KEY_BASE` with `fly secrets set SECRET_KEY_BASE=$(mix phx.gen.secret)`; `PHX_HOST` to the final host in `fly.toml`.
- [ ] **Step 4:** `fly deploy` → `https://<app>.fly.dev` loads over HTTPS on desktop and on a phone; filters, case studies and hero work; reduced-motion check repeated in production.
- [ ] **Step 5 [Author]:** If practical, add subdomain: `fly certs add <sub.domain>`, create the DNS record at the registrar, update `PHX_HOST`, redeploy. Add a link from the main website.
- [ ] **Step 6:** README "Live demo" section with URL and a screenshot; commit `chore: Fly.io release and deploy (STO-37)`; push, CI green.
- [ ] **Step 7:** Move STO-30…STO-37 to Done in Linear as each is verified; mark milestone Portfolio MVP complete.
