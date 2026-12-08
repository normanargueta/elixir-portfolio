defmodule PortfolioWeb.NotFoundError do
  @moduledoc "Raised for pages that don't exist; Plug renders it as a 404."
  defexception message: "not found", plug_status: 404
end
