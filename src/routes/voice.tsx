import { createFileRoute } from "@tanstack/react-router";
import { Voice } from "@/features/vyapar/voice";
export const Route = createFileRoute("/voice")({
  head: () => ({
    meta: [
      { title: "Voice Transactions | Paytm VyaparMitra" },
      {
        name: "description",
        content:
          "Review and confirm simulated voice transactions into a connected merchant ledger.",
      },
      { property: "og:title", content: "Voice Transactions | Paytm VyaparMitra" },
      {
        property: "og:description",
        content:
          "Review and confirm simulated voice transactions into a connected merchant ledger.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Voice,
});
