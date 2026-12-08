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
    <article
      id={"project-#{@project.slug}"}
      class="group flex flex-col overflow-hidden rounded-box border border-line bg-base-200 transition-colors duration-150 hover:border-line-strong"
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
            class="hover:text-primary focus-visible:text-primary"
          >
            {@project.name}
          </.link>
        </h3>
        <p class="text-sm leading-relaxed text-muted">{@project.summary}</p>
        <ul class="mt-auto flex flex-wrap gap-2 pt-2" aria-label="Technologies">
          <li :for={tag <- @project.tags} class="font-mono text-xs text-secondary">#{tag}</li>
        </ul>
        <div
          :if={@project.repo_url || @project.demo_url || @project.post_url}
          class="flex flex-wrap gap-x-4 gap-y-1 text-sm"
        >
          <a :if={@project.repo_url} href={@project.repo_url} class="link link-secondary">Code</a>
          <a :if={@project.demo_url} href={@project.demo_url} class="link link-secondary">
            Live demo
          </a>
          <a :if={@project.post_url} href={@project.post_url} class="link link-secondary">
            LinkedIn post
          </a>
        </div>
      </div>
    </article>
    """
  end
end
