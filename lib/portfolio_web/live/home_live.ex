defmodule PortfolioWeb.HomeLive do
  @moduledoc """
  The one-page home: hero, about, projects and contact sections.
  """
  use PortfolioWeb, :live_view

  alias Portfolio.Projects

  @impl true
  def mount(_params, _session, socket) do
    {:ok,
     socket
     |> assign(:page_title, "Elixir engineer")
     |> assign(:projects, Projects.all())}
  end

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
              [One-line intro: what you build and what you're looking for.]
            </p>
            <div class="flex flex-wrap gap-3">
              <a href="#projects" class="btn btn-primary">See projects</a>
              <a href="https://github.com/normanargueta" class="btn btn-outline border-line-strong">
                GitHub
              </a>
            </div>
          </div>
          <%!-- Three.js canvas mounts here in STO-33 --%>
          <div id="hero-visual" class="size-48 shrink-0 md:size-80" aria-hidden="true"></div>
        </div>
      </section>

      <section id="about" class="border-t border-line">
        <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10">
          <h2 class="text-2xl font-bold">About</h2>
          <p class="mt-4 max-w-2xl leading-relaxed text-muted">
            [A short paragraph about you: background, what you enjoy building, what you're learning.]
          </p>
        </div>
      </section>

      <section id="projects" class="border-t border-line">
        <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10">
          <h2 class="text-2xl font-bold">Projects</h2>
          <p :if={@projects == []} class="mt-4 text-muted">Projects are on their way.</p>
          <%!-- Gallery and filters: STO-34 --%>
        </div>
      </section>

      <section id="contact" class="border-t border-line">
        <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10">
          <h2 class="text-2xl font-bold">Contact</h2>
          <ul class="mt-4 flex flex-wrap gap-6">
            <li>
              <a href="https://github.com/normanargueta" class="link link-secondary">GitHub</a>
            </li>
          </ul>
        </div>
      </section>
    </Layouts.app>
    """
  end
end
