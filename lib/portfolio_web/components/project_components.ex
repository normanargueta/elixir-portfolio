defmodule PortfolioWeb.ProjectComponents do
  @moduledoc """
  Gallery building blocks: the technology filter bar and the project card.
  """
  use PortfolioWeb, :html

  alias Portfolio.Projects.Project

  @doc """
  Single-select filter bar. `selected` is the active tag or `nil` (All).
  Buttons send `"filter"` with `tech`; the LiveView turns that into a URL patch.
  """
  attr :tags, :list, required: true
  attr :selected, :string, default: nil

  def tag_filter(assigns) do
    ~H"""
    <div
      id="tag-filter"
      role="group"
      aria-label="Filter projects by technology"
      class="flex flex-wrap gap-2"
    >
      <button
        id="filter-all"
        type="button"
        phx-click="filter"
        aria-pressed={to_string(is_nil(@selected))}
        class={chip_class(is_nil(@selected))}
      >
        All
      </button>
      <button
        :for={tag <- @tags}
        type="button"
        phx-click="filter"
        phx-value-tech={tag}
        aria-pressed={to_string(tag == @selected)}
        class={chip_class(tag == @selected)}
      >
        {tag}
      </button>
    </div>
    """
  end

  defp chip_class(active?) do
    [
      "rounded-full border px-3 py-1 font-mono text-sm transition-colors duration-150",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
      if(active?,
        do: "border-primary bg-primary/15 text-primary",
        else: "border-line-strong text-muted hover:border-primary hover:text-base-content"
      )
    ]
  end

  @doc "A project card linking to its case study. Optional parts render only when present."
  attr :project, Project, required: true

  def project_card(assigns) do
    assigns = assign(assigns, :shot, List.first(assigns.project.screenshots))

    ~H"""
    <%!-- The title link stretches over the whole card (after:inset-0), so a click
         anywhere opens the case study. Outside links sit above it (relative z-10). --%>
    <article
      id={"project-#{@project.slug}"}
      class="group relative flex flex-col overflow-hidden rounded-box border border-line bg-base-200 transition-colors duration-150 hover:border-primary/60 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary"
    >
      <img
        :if={@shot}
        src={@shot.src}
        alt={@shot.alt}
        loading="lazy"
        class="aspect-video w-full border-b border-line object-cover object-top"
      />
      <div class="flex flex-1 flex-col gap-3 p-5">
        <h3 class="text-lg font-bold">
          <.link
            navigate={~p"/projects/#{@project.slug}"}
            class="after:absolute after:inset-0 group-hover:text-primary focus-visible:outline-none"
          >
            {@project.name}
          </.link>
        </h3>
        <p class="text-sm leading-relaxed text-muted">{@project.summary}</p>
        <ul class="mt-auto flex flex-wrap gap-2 pt-2" aria-label="Technologies">
          <li :for={tag <- @project.tags} class="font-mono text-xs text-secondary">#{tag}</li>
        </ul>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <%!-- Visual cue only: the stretched title link is the keyboard target --%>
          <.link
            navigate={~p"/projects/#{@project.slug}"}
            class="case-study-link font-mono text-primary group-hover:underline"
            tabindex="-1"
            aria-hidden="true"
          >
            Case study →
          </.link>
          <a
            :if={@project.repo_url}
            href={@project.repo_url}
            class="link link-secondary relative z-10"
          >
            Code
          </a>
          <a
            :if={@project.demo_url}
            href={@project.demo_url}
            class="link link-secondary relative z-10"
          >
            Live demo
          </a>
          <a
            :if={@project.post_url}
            href={@project.post_url}
            class="link link-secondary relative z-10"
          >
            LinkedIn post
          </a>
        </div>
      </div>
    </article>
    """
  end
end
