import { createFileRoute } from "@tanstack/react-router";
import { Assistant } from "@/features/vyapar/assistant";
export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI Business Assistant | Paytm VyaparMitra" },
      {
        name: "description",
        content:
          "Conversations about your merchant demo records, purchases, customer credit and potential ITC.",
      },
      { property: "og:title", content: "AI Business Assistant | Paytm VyaparMitra" },
      {
        property: "og:description",
        content:
          "Conversations about your merchant demo records, purchases, customer credit and potential ITC.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Assistant,
});
