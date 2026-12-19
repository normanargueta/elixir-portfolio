defmodule Portfolio.Projects do
  @moduledoc """
  The portfolio's projects. Plain data compiled into the app: no database.

  Only verified projects belong in `@projects` (see the design spec).
  """

  alias Portfolio.Projects.Project

  @projects [
    %Project{
      slug: "mnemoji",
      name: "mnemoji",
      summary:
        "A bilingual (Spanish and English) app for learning all 2,136 Jōyō kanji with " <>
          "curated mnemonics and community discussion. Browse, search and filter by JLPT " <>
          "level, stroke count and radical; save kanji; and discuss them in nested, scored " <>
          "threads with reporting and moderation. Built on Phoenix LiveView and the Ash " <>
          "Framework with Postgres, email and Google sign-in, Oban jobs for image " <>
          "processing, and a GraphQL API with token sessions that shares the same rules " <>
          "as the web app.",
      tags: ["Elixir", "Phoenix", "LiveView", "Ash", "GraphQL"],
      demo_url: "https://mnemoji.app",
      screenshots: [
        %{
          src: "/images/projects/mnemoji.webp",
          alt:
            "mnemoji home page in Spanish: a kanji search box, filters for availability, " <>
              "JLPT level, stroke count and radical, and a grid of the 2,136 kanji"
        }
      ]
    },
    %Project{
      slug: "live-route",
      name: "LiveRoute",
      summary:
        "A real-time fleet tracker: 20 simulated drivers move along intercity routes across " <>
          "El Salvador, and every connected browser sees them move live. Each driver is its own " <>
          "supervised GenServer under a DynamicSupervisor. Positions go to ETS as a snapshot for " <>
          "the first page load and to Phoenix PubSub as a stream for live updates. A LiveView " <>
          "pushes them to a Mapbox map through a JS hook. No database.",
      tags: ["Elixir", "Phoenix", "LiveView", "OTP"],
      repo_url: "https://github.com/normanargueta/live_route",
      post_url:
        "https://www.linkedin.com/posts/norman-argueta_elixir-phoenix-otp-ugcPost-7464795034027188224-h0H5/",
      screenshots: [
        %{
          src: "/images/projects/live-route.webp",
          alt:
            "Dark map of El Salvador with colored intercity routes, about twenty driver pins " <>
              "in motion, and a live panel listing each driver's coordinates"
        }
      ]
    },
    %Project{
      slug: "dungeon-telemetry",
      name: "Dungeon Telemetry",
      summary:
        "Game telemetry ingestion. Game clients POST batches of events to a Phoenix endpoint " <>
          "on Bandit, which publishes each event to Kafka keyed by session, so a session's " <>
          "events stay in order within one partition. A Broadway pipeline consumes them. " <>
          "Redpanda stands in for Kafka locally. The demo drives it with Dungeon Pulse, a " <>
          "small arcade game that streams kill, damage and wave events as you play. Early " <>
          "stage, with a roadmap toward idempotent publishing, a dead-letter topic and a " <>
          "LiveView dashboard.",
      tags: ["Elixir", "Phoenix", "Kafka", "Broadway"],
      repo_url: "https://github.com/normanargueta/dungeon_telemetry",
      post_url:
        "https://www.linkedin.com/posts/norman-argueta_elixir-gamedev-kafka-ugcPost-7517986012078264320-iQiE/",
      screenshots: [
        %{
          src: "/images/projects/dungeon-telemetry.webp",
          alt:
            "The Dungeon Pulse arcade game running over an IEx session that logs each " <>
              "telemetry event as the pipeline processes it"
        }
      ]
    },
    %Project{
      slug: "elixir-claude-agents",
      name: "Elixir Claude Agents",
      summary:
        "AI agents built from scratch in plain Elixir on the Anthropic Messages API, in " <>
          "eight modules. A tool-calling agent, plus a code agent where the model writes " <>
          "Elixir that runs under an AST module allowlist and a supervised Task timeout. " <>
          "Retrieval over local docs with Bumblebee and Nx embeddings, multi-agent setups, " <>
          "a hand-written MCP client and server, a Plug and Bandit web UI that streams each " <>
          "agent step over server-sent events, and :telemetry for token and cost totals. " <>
          "It ends in a research-assistant capstone.",
      tags: ["Elixir", "AI", "MCP", "Nx"],
      repo_url: "https://github.com/normanargueta/elixir-claude-agents",
      screenshots: [
        %{
          src: "/images/projects/elixir-claude-agents.webp",
          alt:
            "The research assistant web UI: one streamed step calling the knowledge_base and " <>
              "web_search tools, then a formatted answer ending in a list of sources"
        }
      ]
    },
    %Project{
      slug: "gem-el-salvador",
      name: "Global Elixir Meetup · El Salvador",
      summary:
        "The site for the San Salvador edition of the Global Elixir Meetup (September 2025). " <>
          "A Phoenix LiveView app in Spanish with the event details, the local team and the " <>
          "other cities taking part. Data is static, so there is no database, and it is " <>
          "deployed on Fly.io.",
      tags: ["Elixir", "Phoenix", "LiveView"],
      demo_url: "https://elixir-meetup-app.fly.dev",
      screenshots: [
        %{
          src: "/images/projects/gem-el-salvador.webp",
          alt:
            "Landing page of the Global Elixir Meetup El Salvador site: a Spanish headline, " <>
              "event dates and an Elixir potion jar illustration"
        }
      ]
    },
    %Project{
      slug: "nerves-weather-station",
      name: "Nerves Weather Station",
      summary:
        "A weather station built while working through the book \"Build a Weather Station " <>
          "with Elixir and Nerves\". Nerves firmware on a Raspberry Pi reads temperature, " <>
          "pressure, air quality and light sensors and publishes readings over HTTP to a " <>
          "Phoenix API, which stores them in TimescaleDB. On top of that sits a live " <>
          "dashboard built with Hologram: each saved reading is broadcast and pushed to " <>
          "every open tab, with no refresh. Organized as a poncho project: firmware, web " <>
          "app and publisher library.",
      tags: ["Elixir", "Phoenix", "Nerves", "IoT", "Hologram"],
      repo_url: "https://github.com/normanargueta/elixir-nerves-weather-station",
      post_url:
        "https://www.linkedin.com/posts/norman-argueta_elixir-hologram-nerves-ugcPost-7470459056248336385-HSfG/",
      screenshots: [
        %{
          src: "/images/projects/nerves-weather-station.webp",
          alt:
            "Two browser windows showing the same Weather Station dashboard: temperature, " <>
              "pressure, altitude and light cards above a live feed of readings, in sync"
        }
      ]
    },
    %Project{
      slug: "phoenix-load-test",
      name: "Phoenix Load Test",
      summary:
        "A Phoenix JSON API with a built-in mix task for load testing. mix load_test " <>
          "seeds users, runs a k6 script in Docker that ramps to 50 virtual users, checks " <>
          "p95 latency and error-rate thresholds, then cleans up. It handles Docker " <>
          "networking differences between macOS and Linux.",
      tags: ["Elixir", "Phoenix", "Ecto", "k6"],
      repo_url: "https://github.com/normanargueta/elixir-phoenix-load-test"
    }
  ]

  @doc """
  All projects, in display order.

  Reads `:portfolio, :projects` from the application env when set, so tests
  can swap in fixtures; otherwise returns the compiled-in list.
  """
  @spec all() :: [Project.t()]
  def all, do: Application.get_env(:portfolio, :projects, @projects)

  @doc "The project with the given slug, or `nil`."
  @spec get_by_slug(String.t()) :: Project.t() | nil
  def get_by_slug(slug), do: Enum.find(all(), &(&1.slug == slug))

  @doc """
  Tags worth filtering by: unique, sorted, and without any tag every project
  has (a filter that keeps everything narrows nothing).
  """
  @spec filter_tags([Project.t()]) :: [String.t()]
  def filter_tags(projects) do
    projects
    |> Enum.flat_map(& &1.tags)
    |> Enum.uniq()
    |> Enum.reject(fn tag -> Enum.all?(projects, &(tag in &1.tags)) end)
    |> Enum.sort()
  end

  @doc "Projects with the given tag, in original order. `nil` means no filter."
  @spec filter([Project.t()], String.t() | nil) :: [Project.t()]
  def filter(projects, nil), do: projects
  def filter(projects, tag), do: Enum.filter(projects, &(tag in &1.tags))
end
