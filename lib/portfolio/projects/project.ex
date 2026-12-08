defmodule Portfolio.Projects.Project do
  @moduledoc """
  A portfolio project: one card in the gallery and one case-study page.
  """

  @enforce_keys [:slug, :name, :summary, :tags]
  defstruct [
    :slug,
    :name,
    :summary,
    :tags,
    repo_url: nil,
    demo_url: nil,
    post_url: nil,
    screenshots: []
  ]

  @type screenshot :: %{src: String.t(), alt: String.t()}

  @type t :: %__MODULE__{
          slug: String.t(),
          name: String.t(),
          summary: String.t(),
          tags: [String.t()],
          repo_url: String.t() | nil,
          demo_url: String.t() | nil,
          post_url: String.t() | nil,
          screenshots: [screenshot()]
        }
end
