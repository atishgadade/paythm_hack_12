import { createFileRoute } from "@tanstack/react-router";
import { Invoices } from "@/features/vyapar/invoices";
export const Route = createFileRoute("/invoices")({
  head: () => ({
    meta: [
      { title: "Invoice Scanner | Paytm VyaparMitra" },
      {
        name: "description",
        content:
          "Review simulated invoice extraction and save purchase bills into your merchant records.",
      },
      { property: "og:title", content: "Invoice Scanner | Paytm VyaparMitra" },
      {
        property: "og:description",
        content:
          "Review simulated invoice extraction and save purchase bills into your merchant records.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Invoices,
});
