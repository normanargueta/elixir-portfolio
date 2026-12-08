defmodule Portfolio.ProjectsTest do
  use ExUnit.Case, async: false

  alias Portfolio.Projects
  alias Portfolio.Projects.Project

  @a %Project{slug: "alpha", name: "Alpha", summary: "A.", tags: ["Elixir"]}
  @b %Project{slug: "beta", name: "Beta", summary: "B.", tags: ["Elixir"]}

  setup do
    previous = Application.fetch_env(:portfolio, :projects)
    Application.put_env(:portfolio, :projects, [@a, @b])

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:portfolio, :projects, value)
        :error -> Application.delete_env(:portfolio, :projects)
      end
    end)
  end

  describe "all/0" do
    test "returns the configured projects in order" do
      assert Projects.all() == [@a, @b]
    end
  end

  describe "get_by_slug/1" do
    test "returns the project with that slug" do
      assert Projects.get_by_slug("beta") == @b
    end

    test "returns nil for an unknown slug" do
      assert Projects.get_by_slug("nope") == nil
    end
  end

  describe "filter_tags/1" do
    import Portfolio.ProjectsFixtures

    test "returns unique tags, sorted, without tags every project has" do
      assert Projects.filter_tags([weather(), meetup(), telemetry()]) ==
               ["LiveView", "Nerves", "Telemetry"]
    end

    test "returns no tags for a single project" do
      assert Projects.filter_tags([weather()]) == []
    end

    test "returns no tags for no projects" do
      assert Projects.filter_tags([]) == []
    end
  end

  describe "filter/2" do
    import Portfolio.ProjectsFixtures

    test "nil tag returns all projects" do
      projects = [weather(), meetup(), telemetry()]
      assert Projects.filter(projects, nil) == projects
    end

    test "returns projects with the tag, in original order" do
      assert Projects.filter([weather(), meetup(), telemetry()], "LiveView") ==
               [meetup(), telemetry()]
    end

    test "matching is exact and case-sensitive" do
      assert Projects.filter([weather(), meetup(), telemetry()], "liveview") == []
    end
  end

  describe "Project struct" do
    test "defaults optional fields" do
      assert %Project{repo_url: nil, demo_url: nil, post_url: nil, screenshots: []} = @a
    end
  end
end
