defmodule Portfolio.PublishedProjectsTest do
  # Checks the real, compiled-in project list (no fixtures).
  use ExUnit.Case, async: false

  alias Portfolio.Projects

  test "every published project has valid fields" do
    projects = Projects.all()
    assert projects != [], "no projects published"

    slugs = Enum.map(projects, & &1.slug)
    assert slugs == Enum.uniq(slugs), "duplicate slugs"

    for project <- projects do
      assert project.slug =~ ~r/^[a-z0-9-]+$/, "bad slug #{inspect(project.slug)}"
      assert String.trim(project.summary) != "", "#{project.slug}: empty summary"
      assert project.tags != [], "#{project.slug}: no tags"

      for url <- [project.repo_url, project.demo_url, project.post_url], url do
        assert url =~ ~r{^https://}, "#{project.slug}: non-https link #{url}"
      end

      for shot <- project.screenshots do
        assert File.exists?(Path.join("priv/static", shot.src)), "missing #{shot.src}"
        assert String.trim(shot.alt) != "", "#{project.slug}: screenshot without alt text"
      end
    end
  end
end
