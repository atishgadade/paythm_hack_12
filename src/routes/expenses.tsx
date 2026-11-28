import { createFileRoute } from "@tanstack/react-router";
import { Expenses } from "@/features/vyapar/expenses";
export const Route = createFileRoute("/expenses")({
  head: () => ({
    meta: [
      { title: "Expenses & Purchases | Paytm VyaparMitra" },
      {
        name: "description",
        content: "Search and filter your sales, purchases, expenses, credit and payment records.",
      },
      { property: "og:title", content: "Expenses & Purchases | Paytm VyaparMitra" },
      {
        property: "og:description",
        content: "Search and filter your sales, purchases, expenses, credit and payment records.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Expenses,
});
