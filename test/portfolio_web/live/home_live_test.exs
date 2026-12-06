defmodule PortfolioWeb.HomeLiveTest do
  use PortfolioWeb.ConnCase, async: true

  import Phoenix.LiveViewTest

  test "renders all sections", %{conn: conn} do
    {:ok, _view, html} = live(conn, ~p"/")

    for id <- ~w(hero about projects contact) do
      assert html =~ ~s(id="#{id}"), "missing section ##{id}"
    end
  end

  test "has a skip link to main content", %{conn: conn} do
    {:ok, _view, html} = live(conn, ~p"/")

    assert html =~ ~s(href="#main")
    assert html =~ ~s(id="main")
  end

  test "nav links target sections", %{conn: conn} do
    {:ok, _view, html} = live(conn, ~p"/")

    for id <- ~w(about projects contact) do
      assert html =~ ~s(href="/##{id}"), "missing nav link to /##{id}"
    end
  end

  test "mobile menu toggle is a labelled button", %{conn: conn} do
    {:ok, view, _html} = live(conn, ~p"/")

    assert has_element?(view, ~s(button[aria-controls="mobile-menu"][aria-expanded="false"]))
  end
end
