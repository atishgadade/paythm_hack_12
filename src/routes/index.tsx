import { createFileRoute } from "@tanstack/react-router";
import { Overview } from "@/features/vyapar/overview";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview | Paytm VyaparMitra" },
      {
        name: "description",
        content:
          "Your merchant business dashboard: sales, purchases, customer Udhar and potential ITC in one demo workspace.",
      },
      { property: "og:title", content: "Overview | Paytm VyaparMitra" },
      {
        property: "og:description",
        content:
          "Track your business activity and financial health with the unified VyaparMitra demo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});
