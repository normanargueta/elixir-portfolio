defmodule PortfolioWeb.HomeLiveTest do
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

  test "choosing a mobile menu link closes the menu and resets aria-expanded", %{conn: conn} do
    {:ok, view, _html} = live(conn, ~p"/")

    assert has_element?(view, ~s(#mobile-menu-button[aria-expanded="false"]))

    [on_click] =
      view
      |> render()
      |> LazyHTML.from_document()
      |> LazyHTML.query("#mobile-menu")
      |> LazyHTML.attribute("phx-click")

    commands = Jason.decode!(on_click)
    assert ["hide", %{"to" => "#mobile-menu"}] in commands

    assert Enum.any?(commands, fn
             ["set_attr", %{"to" => "#mobile-menu-button", "attr" => ["aria-expanded", "false"]}] ->
               true

             _ ->
               false
           end),
           "menu links must set aria-expanded back to false: #{on_click}"
  end

  test "contact lists GitHub and LinkedIn", %{conn: conn} do
    {:ok, view, _html} = live(conn, ~p"/")

    assert has_element?(view, ~s(#contact a[href="https://github.com/normanargueta"]))
    assert has_element?(view, ~s(#contact a[href="https://www.linkedin.com/in/norman-argueta/"]))
  end

  test "hero has a decorative 3D mount the LiveView won't patch", %{conn: conn} do
    {:ok, view, _html} = live(conn, ~p"/")

    assert has_element?(
             view,
             ~s(#hero #hero-canvas[phx-hook="Hero"][phx-update="ignore"][aria-hidden="true"])
           )
  end

  describe "gallery and filters" do
    test "shows a card per project and a button per filter tag", %{conn: conn} do
      {:ok, view, _html} = live(conn, ~p"/")

      for slug <- ~w(weather meetup telemetry bare) do
        assert has_element?(view, "#project-#{slug}")
      end

      for tag <- ~w(LiveView Nerves Telemetry) do
        assert has_element?(view, ~s(button[phx-value-tech="#{tag}"]))
      end

      refute has_element?(view, ~s(button[phx-value-tech="Elixir"]))
      assert has_element?(view, ~s(#filter-all[aria-pressed="true"]))
    end

    test "clicking a tag filters and patches the URL", %{conn: conn} do
      {:ok, view, _html} = live(conn, ~p"/")

      view |> element(~s(button[phx-value-tech="Nerves"])) |> render_click()
      assert_patch(view, ~p"/?tech=Nerves")

      assert has_element?(view, "#project-weather")
      refute has_element?(view, "#project-meetup")
      refute has_element?(view, "#project-telemetry")
      assert has_element?(view, ~s(button[phx-value-tech="Nerves"][aria-pressed="true"]))
      assert has_element?(view, ~s(#filter-all[aria-pressed="false"]))
    end

    test "loading ?tech=LiveView shows only matching projects", %{conn: conn} do
      {:ok, view, _html} = live(conn, ~p"/?tech=LiveView")

      assert has_element?(view, "#project-meetup")
      assert has_element?(view, "#project-telemetry")
      refute has_element?(view, "#project-weather")
      refute has_element?(view, "#project-bare")
    end

    test "unknown tech param shows all projects", %{conn: conn} do
      {:ok, view, _html} = live(conn, ~p"/?tech=<script>")

      for slug <- ~w(weather meetup telemetry bare) do
        assert has_element?(view, "#project-#{slug}")
      end

      assert has_element?(view, ~s(#filter-all[aria-pressed="true"]))
      refute has_element?(view, ~s(button[phx-value-tech][aria-pressed="true"]))
    end

    test "All button clears the filter", %{conn: conn} do
      {:ok, view, _html} = live(conn, ~p"/?tech=Nerves")

      view |> element("#filter-all") |> render_click()
      assert_patch(view, ~p"/")
      assert has_element?(view, "#project-meetup")
    end

    test "card links to its case study and shows links only when present", %{conn: conn} do
      {:ok, view, _html} = live(conn, ~p"/")

      assert has_element?(view, ~s(#project-meetup a[href="/projects/meetup"]))
      assert has_element?(view, ~s(#project-meetup a[href="https://example.com/meetup-demo"]))
      assert has_element?(view, ~s(#project-telemetry img[alt="Telemetry dashboard"]))
      assert has_element?(view, ~s(#project-meetup a[href="https://example.com/meetup-post"]))
      refute has_element?(view, ~s(#project-weather a[href="https://example.com/meetup-post"]))
    end

    test "every card has a visible case study link and a full-card click target", %{conn: conn} do
      {:ok, view, _html} = live(conn, ~p"/")

      for slug <- ~w(weather meetup telemetry bare) do
        assert view
               |> element(~s(#project-#{slug} a[href="/projects/#{slug}"].case-study-link))
               |> render() =~ "Case study"

        # the title link stretches over the whole card
        assert has_element?(
                 view,
                 ~s(#project-#{slug} h3 a[href="/projects/#{slug}"][class*="after:inset-0"])
               )
      end
    end

    test "card without demo_url or screenshots renders no empty link or img", %{conn: conn} do
      {:ok, view, _html} = live(conn, ~p"/")

      assert has_element?(view, "#project-bare")
      refute has_element?(view, "#project-bare img")
      refute has_element?(view, ~s(#project-bare a[href=""]))
      refute has_element?(view, "#project-bare a:not([href^='/projects/'])")
    end
  end
end
