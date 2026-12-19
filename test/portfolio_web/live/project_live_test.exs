defmodule PortfolioWeb.ProjectLiveTest do
  use PortfolioWeb.ConnCase, async: false

  import Phoenix.LiveViewTest
  import Portfolio.ProjectsFixtures

  setup do
    previous = Application.fetch_env(:portfolio, :projects)
    Application.put_env(:portfolio, :projects, list())

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:portfolio, :projects, value)
        :error -> Application.delete_env(:portfolio, :projects)
      end
    end)
  end

  test "renders a case study", %{conn: conn} do
    {:ok, view, html} = live(conn, ~p"/projects/telemetry")

    assert html =~ "Telemetry Fixture"
    assert html =~ "A Telemetry fixture."
    assert has_element?(view, ~s(#case-study img[alt="Telemetry dashboard"]))
    assert has_element?(view, ~s(#case-study a[href="/#projects"]))
  end

  test "case study has a decorative themed 3D header for its project", %{conn: conn} do
    {:ok, view, _html} = live(conn, ~p"/projects/weather")

    assert has_element?(
             view,
             ~s(#case-study #case-header[phx-hook="CaseHeader"][phx-update="ignore"][aria-hidden="true"][data-scene="weather"])
           )
  end

  test "shows repo and demo links when present", %{conn: conn} do
    {:ok, view, _html} = live(conn, ~p"/projects/meetup")

    assert has_element?(view, ~s(#case-study a[href="https://example.com/meetup"]))
    assert has_element?(view, ~s(#case-study a[href="https://example.com/meetup-demo"]))
    assert has_element?(view, ~s(#case-study a[href="https://example.com/meetup-post"]))
  end

  test "project without links or screenshots renders cleanly", %{conn: conn} do
    {:ok, view, _html} = live(conn, ~p"/projects/bare")

    refute has_element?(view, "#case-study img")
    refute has_element?(view, ~s(#case-study a[href^="http"]))
  end

  test "unknown slug is a 404", %{conn: conn} do
    assert_raise PortfolioWeb.NotFoundError, fn -> live(conn, ~p"/projects/nope") end
  end
end
