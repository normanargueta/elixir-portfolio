defmodule Portfolio.Projects do
  @moduledoc """
  The portfolio's projects. Plain data compiled into the app: no database.

  Only verified projects belong in `@projects` (see the design spec).
  """

  alias Portfolio.Projects.Project

  @projects []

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
