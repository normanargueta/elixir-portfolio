defmodule PortfolioWeb.HomeLive do
  @moduledoc """
  The one-page home: hero, about, projects and contact sections.
  """
  use PortfolioWeb, :live_view

  import PortfolioWeb.ProjectComponents

  alias Portfolio.Projects

  @impl true
  def mount(_params, _session, socket) do
    {:ok,
     socket
     |> assign(:page_title, "Elixir engineer")
     |> assign(:projects, Projects.all())
     |> assign(:tags, Projects.filter_tags(Projects.all()))}
  end

  # The URL is the source of truth for the filter: links and back/forward work.
  # Unknown values (typos, stale links, injection attempts) fall back to "All".
  @impl true
  def handle_params(params, _uri, socket) do
    selected = if params["tech"] in socket.assigns.tags, do: params["tech"]

    {:noreply,
     socket
     |> assign(:selected, selected)
     |> assign(:visible, Projects.filter(socket.assigns.projects, selected))}
  end

  @impl true
  def handle_event("filter", %{"tech" => tech}, socket),
    do: {:noreply, push_patch(socket, to: ~p"/?#{[tech: tech]}")}

  def handle_event("filter", _params, socket),
    do: {:noreply, push_patch(socket, to: ~p"/")}

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash}>
      <section id="hero" class="relative overflow-hidden">
        <div class="mx-auto flex max-w-6xl flex-col-reverse items-center gap-10 px-4 py-16 sm:px-6 md:flex-row md:py-24 lg:px-10">
          <div class="flex flex-1 flex-col gap-5">
            <p class="font-mono text-sm font-semibold text-primary">iex&gt; Portfolio.hello()</p>
            <h1 class="text-4xl leading-tight font-bold text-base-content sm:text-5xl">
              Elixir engineer building fault-tolerant things.
            </h1>
            <p class="max-w-xl text-lg leading-relaxed text-muted">
              I build distributed systems, real-time applications and practical software with Elixir, OTP, Phoenix and LiveView.
            </p>
            <div class="flex flex-wrap gap-3">
              <a href="#projects" class="btn btn-primary">See projects</a>
              <a href="https://github.com/normanargueta" class="btn btn-outline border-line-strong">
                GitHub
              </a>
            </div>
          </div>
          <%!-- Three.js owns this element (assets/js/hooks/hero.js); LiveView must not patch it --%>
          <div
            id="hero-canvas"
            phx-hook="Hero"
            phx-update="ignore"
            aria-hidden="true"
            class="w-full max-w-sm shrink-0 md:w-[26rem] md:max-w-none lg:w-[30rem]"
          >
          </div>
        </div>
      </section>

      <section id="about" class="border-t border-line">
        <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10">
          <h2 class="text-2xl font-bold">About</h2>
          <p class="mt-4 max-w-2xl leading-relaxed text-muted">
            I'm a software engineer in El Salvador. Before Elixir I shipped work in JavaScript and React, Python, Rust and Flutter, and spent time on game backends. Now I build small, focused systems to go deep on the BEAM: supervision trees, back-pressure pipelines and real-time interfaces. I also built the site for the Global Elixir Meetup in San Salvador.
          </p>
        </div>
      </section>

      <section id="projects" class="border-t border-line">
        <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10">
          <h2 class="text-2xl font-bold">Projects</h2>
          <p :if={@projects == []} class="mt-4 text-muted">Projects are on their way.</p>
          <div :if={@projects != []} class="mt-6 flex flex-col gap-6">
            <.tag_filter :if={@tags != []} tags={@tags} selected={@selected} />
            <div id="project-grid" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <.project_card :for={project <- @visible} project={project} />
            </div>
          </div>
        </div>
      </section>

      <section id="contact" class="border-t border-line">
        <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10">
          <h2 class="text-2xl font-bold">Contact</h2>
          <ul class="mt-4 flex flex-wrap gap-6">
            <li>
              <a href="https://github.com/normanargueta" class="link link-secondary">GitHub</a>
            </li>
            <li>
              <a href="https://www.linkedin.com/in/norman-argueta/" class="link link-secondary">
                LinkedIn
              </a>
            </li>
          </ul>
        </div>
      </section>
    </Layouts.app>
    """
  end
end
