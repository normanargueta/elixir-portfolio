defmodule PortfolioWeb.DarkThemeTest do
  use PortfolioWeb.ConnCase, async: true

  test "pages are always rendered with the dark theme", %{conn: conn} do
    html = conn |> get(~p"/") |> html_response(200)

    assert html =~ ~r/<html[^>]*\sdata-theme="dark"/
  end

  test "there is no theme switcher", %{conn: conn} do
    html = conn |> get(~p"/") |> html_response(200)

    refute html =~ "phx:set-theme"
    refute html =~ "phx:theme"
  end
end
