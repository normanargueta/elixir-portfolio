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
end
