import { createFileRoute } from "@tanstack/react-router";
import { Reports } from "@/features/vyapar/reports";
export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports & CA Export | Paytm VyaparMitra" },
      {
        name: "description",
        content: "Preview and export illustrative business summaries for accountant review.",
      },
      { property: "og:title", content: "Reports & CA Export | Paytm VyaparMitra" },
      {
        property: "og:description",
        content: "Preview and export illustrative business summaries for accountant review.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Reports,
});
