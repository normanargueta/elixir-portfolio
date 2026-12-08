# Developer Portfolio

A dark, responsive developer portfolio built with Phoenix LiveView and a
Three.js hero. It showcases verified Elixir projects with a filterable
gallery and short case studies.

Part of the Elixir Engineering Sprint (week 1). Design and trade-offs:
[`docs/superpowers/specs/2026-12-06-developer-portfolio-design.md`](docs/superpowers/specs/2026-12-06-developer-portfolio-design.md).

## Live demo

https://norman-argueta-portfolio.fly.dev

## Stack

- Elixir 1.18 / OTP 27, Phoenix 1.8, Phoenix LiveView
- No database: project data lives in a plain Elixir module
- Tailwind CSS + daisyUI (single dark theme), esbuild
- Three.js for the hero animation

## Prerequisites

- Elixir 1.18 and Erlang/OTP 27
- Node.js 22 (for Three.js via npm)

## Setup

```sh
mix setup          # fetch deps, install and build assets
mix phx.server     # start at http://localhost:4000
```

Or run inside IEx: `iex -S mix phx.server`.

## Tests and checks

```sh
mix test
mix format --check-formatted
mix compile --warnings-as-errors
```

`mix precommit` runs the generator's bundled checks.
