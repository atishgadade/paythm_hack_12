import { createFileRoute } from "@tanstack/react-router";
import { Alerts } from "@/features/vyapar/alerts";
export const Route = createFileRoute("/alerts")({
  head: () => ({
    meta: [
      { title: "Alerts & Compliance | Paytm VyaparMitra" },
      {
        name: "description",
        content: "Review and resolve demo invoice, customer balance and compliance alerts.",
      },
      { property: "og:title", content: "Alerts & Compliance | Paytm VyaparMitra" },
      {
        property: "og:description",
        content: "Review and resolve demo invoice, customer balance and compliance alerts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Alerts,
});
