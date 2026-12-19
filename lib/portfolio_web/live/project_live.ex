defmodule PortfolioWeb.ProjectLive do
  @moduledoc "A project's case study: summary, screenshots and links."
  use PortfolioWeb, :live_view

  alias Portfolio.Projects

  @impl true
  def mount(%{"slug" => slug}, _session, socket) do
    case Projects.get_by_slug(slug) do
      nil -> raise PortfolioWeb.NotFoundError
      project -> {:ok, socket |> assign(:project, project) |> assign(:page_title, project.name)}
    end
  end

  @impl true
  def render(assigns) do
    ~H"""
    <Layouts.app flash={@flash}>
      <article id="case-study" class="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-10">
        <.link navigate={~p"/#projects"} class="font-mono text-sm text-muted hover:text-primary">
          ← Back to projects
        </.link>
        <%!-- Three.js owns this element (assets/js/hooks/case_header.js); LiveView must not patch it --%>
        <div
          id="case-header"
          phx-hook="CaseHeader"
          phx-update="ignore"
          aria-hidden="true"
          data-scene={@project.slug}
        >
        </div>
        <h1 class="mt-6 text-3xl font-bold sm:text-4xl">{@project.name}</h1>
        <ul class="mt-4 flex flex-wrap gap-3" aria-label="Technologies">
          <li :for={tag <- @project.tags} class="font-mono text-sm text-secondary">#{tag}</li>
        </ul>
        <p class="mt-6 text-lg leading-relaxed text-muted">{@project.summary}</p>
        <div
          :if={@project.repo_url || @project.demo_url || @project.post_url}
          class="mt-6 flex flex-wrap gap-3"
        >
          <a
            :if={@project.repo_url}
            href={@project.repo_url}
            class="btn btn-outline border-line-strong"
          >
            Code
          </a>
          <a :if={@project.demo_url} href={@project.demo_url} class="btn btn-primary">Live demo</a>
          <a
            :if={@project.post_url}
            href={@project.post_url}
            class="btn btn-outline border-line-strong"
          >
            LinkedIn post
          </a>
        </div>
        <div :if={@project.screenshots != []} class="mt-10 flex flex-col gap-6">
          <figure :for={shot <- @project.screenshots}>
            <img
              src={shot.src}
              alt={shot.alt}
              loading="lazy"
              class="w-full rounded-box border border-line"
            />
            <figcaption class="mt-2 text-sm text-muted">{shot.alt}</figcaption>
          </figure>
        </div>
      </article>
    </Layouts.app>
    """
  end
end
