// Single place to customise the template: identity, navigation, footer, floating button.
// Components read from here; pages only pass page-specific content.

export const site = {
  name: "Product",
  url: "https://example.com",
  description: "Placeholder description.",
  logo: { text: "mylogo", alt: "mylogo" },

  nav: {
    links: [
      { label: "Articles", href: "/articles" },
      { label: "FAQ", href: "/faq" },
      { label: "Link three", href: "#" },
    ],
    login: { label: "Log in", href: "/sign-in" },
    cta: { label: "Call to action", href: "#" },
  },

  footer: {
    blurb: "Short description of the product or organisation goes here.",
    columns: [
      { title: "Product", links: [{ label: "Link one", href: "#" }, { label: "Link two", href: "#" }, { label: "Link three", href: "#" }] },
      { title: "Company", links: [{ label: "Link one", href: "#" }, { label: "Link two", href: "#" }] },
    ],
    legal: "© Product. All rights reserved.",
    legalLinks: [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }],
  },

  // Floating button (bottom right). Set to null to disable.
  fab: { label: "Get the app", href: "#" } as { label: string; href: string; icon?: string } | null,
};

export type NavLink = { label: string; href: string };
