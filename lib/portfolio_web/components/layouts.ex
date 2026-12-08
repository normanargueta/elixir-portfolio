defmodule PortfolioWeb.Layouts do
  @moduledoc """
  This module holds layouts and related functionality
  used by your application.
  """
  use PortfolioWeb, :html

  # Embed all files in layouts/* within this module.
  # The default root.html.heex file contains the HTML
  # skeleton of your application, namely HTML headers
  # and other static content.
  embed_templates "layouts/*"

  @nav_links [{"About", "#about"}, {"Projects", "#projects"}, {"Contact", "#contact"}]

  @doc """
  The site layout: skip link, header navigation (with a mobile menu),
  main content and footer.

  ## Examples

      <Layouts.app flash={@flash}>
        <section id="about">...</section>
      </Layouts.app>

  """
  attr :flash, :map, required: true, doc: "the map of flash messages"

  attr :current_scope, :map,
    default: nil,
    doc: "the current [scope](https://phoenix.hexdocs.pm/scopes.html)"

  slot :inner_block, required: true

  def app(assigns) do
    assigns = assign(assigns, :nav_links, @nav_links)

    ~H"""
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-content"
    >
      Skip to content
    </a>

    <header class="sticky top-0 z-40 border-b border-line bg-base-100/90 backdrop-blur">
      <nav
        aria-label="Main"
        class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-10"
      >
        <a href={~p"/"} class="font-mono text-base font-bold text-base-content">
          norman<span class="text-primary">.ex</span>
        </a>

        <ul class="hidden items-center gap-7 text-sm md:flex">
          <li :for={{label, href} <- @nav_links}>
            <a href={nav_href(href)} class="text-base-content/80 hover:text-base-content">
              {label}
            </a>
          </li>
        </ul>

        <button
          id="mobile-menu-button"
          type="button"
          class="inline-flex size-11 items-center justify-center rounded-lg border border-line-strong md:hidden"
          aria-label="Menu"
          aria-controls="mobile-menu"
          aria-expanded="false"
          phx-click={
            JS.toggle(to: "#mobile-menu")
            |> JS.toggle_attribute({"aria-expanded", "true", "false"})
          }
        >
          <.icon name="hero-bars-3" class="size-5" />
        </button>
      </nav>

      <ul
        id="mobile-menu"
        class="hidden border-t border-line px-4 pb-4 md:hidden"
        phx-click={
          JS.hide(to: "#mobile-menu")
          |> JS.set_attribute({"aria-expanded", "false"}, to: "#mobile-menu-button")
        }
      >
        <li :for={{label, href} <- @nav_links}>
          <a href={nav_href(href)} class="block py-3 text-base-content/90">{label}</a>
        </li>
      </ul>
    </header>

    <main id="main" tabindex="-1" class="focus:outline-none">
      {render_slot(@inner_block)}
    </main>

    <footer class="border-t border-line">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:px-6 lg:px-10">
        <span class="font-mono">norman<span class="text-primary">.ex</span></span>
        <span>Built with Phoenix LiveView and Three.js</span>
      </div>
    </footer>

    <.flash_group flash={@flash} />
    """
  end

  # Section anchors live on the home page; prefix "/" so they also work
  # from case-study pages.
  defp nav_href("#" <> _ = anchor), do: "/" <> anchor

  @doc """
  Shows the flash group with standard titles and content.

  ## Examples

      <.flash_group flash={@flash} />
  """
  attr :flash, :map, required: true, doc: "the map of flash messages"
  attr :id, :string, default: "flash-group", doc: "the optional id of flash container"

  def flash_group(assigns) do
    ~H"""
    <div id={@id} aria-live="polite">
      <.flash kind={:info} flash={@flash} />
      <.flash kind={:error} flash={@flash} />

      <.flash
        id="client-error"
        kind={:error}
        title={gettext("We can't find the internet")}
        phx-disconnected={
          show(".phx-client-error #client-error")
          |> JS.remove_attribute("hidden", to: ".phx-client-error #client-error")
        }
        phx-connected={hide("#client-error") |> JS.set_attribute({"hidden", ""})}
        hidden
      >
        {gettext("Attempting to reconnect")}
        <.icon name="hero-arrow-path" class="ml-1 size-3 motion-safe:animate-spin" />
      </.flash>

      <.flash
        id="server-error"
        kind={:error}
        title={gettext("Something went wrong!")}
        phx-disconnected={
          show(".phx-server-error #server-error")
          |> JS.remove_attribute("hidden", to: ".phx-server-error #server-error")
        }
        phx-connected={hide("#server-error") |> JS.set_attribute({"hidden", ""})}
        hidden
      >
        {gettext("Attempting to reconnect")}
        <.icon name="hero-arrow-path" class="ml-1 size-3 motion-safe:animate-spin" />
      </.flash>
    </div>
    """
  end
end
