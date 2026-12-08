defmodule Portfolio.ProjectsFixtures do
  @moduledoc """
  Fixture projects for tests. Not real portfolio content.
  """

  alias Portfolio.Projects.Project

  def weather,
    do: %Project{
      slug: "weather",
      name: "Weather Fixture",
      summary: "A Nerves fixture.",
      tags: ["Elixir", "Nerves"],
      repo_url: "https://example.com/weather"
    }

  def meetup,
    do: %Project{
      slug: "meetup",
      name: "Meetup Fixture",
      summary: "A LiveView fixture.",
      tags: ["Elixir", "LiveView"],
      repo_url: "https://example.com/meetup",
      demo_url: "https://example.com/meetup-demo",
      post_url: "https://example.com/meetup-post"
    }

  def telemetry,
    do: %Project{
      slug: "telemetry",
      name: "Telemetry Fixture",
      summary: "A Telemetry fixture.",
      tags: ["Elixir", "Telemetry", "LiveView"],
      screenshots: [
        %{src: "/images/projects/telemetry/dashboard.png", alt: "Telemetry dashboard"}
      ]
    }

  def bare,
    do: %Project{
      slug: "bare",
      name: "Bare Fixture",
      summary: "No links, no screenshots.",
      tags: ["Elixir"]
    }

  @doc "All four fixtures, in display order."
  def list, do: [weather(), meetup(), telemetry(), bare()]
end
