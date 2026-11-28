import { createFileRoute } from "@tanstack/react-router";
import { Customers } from "@/features/vyapar/customers";
export const Route = createFileRoute("/customers")({
  head: () => ({
    meta: [
      { title: "Customers & Udhar | Paytm VyaparMitra" },
      {
        name: "description",
        content:
          "Track customer balances and record demo payments in your unified business ledger.",
      },
      { property: "og:title", content: "Customers & Udhar | Paytm VyaparMitra" },
      {
        property: "og:description",
        content:
          "Track customer balances and record demo payments in your unified business ledger.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Customers,
});
