import { createFileRoute } from "@tanstack/react-router";
import { SmartCounter } from "@/features/vyapar/smart-counter";

export const Route = createFileRoute("/smart-counter")({
  head: () => ({
    meta: [
      { title: "Smart Counter | Paytm VyaparMitra" },
      {
        name: "description",
        content:
          "Real-time customer face recognition, smart greeting, and visit tracking for your Paytm VyaparMitra counter.",
      },
      { property: "og:title", content: "Smart Counter | Paytm VyaparMitra" },
      {
        property: "og:description",
        content:
          "Real-time customer face recognition, smart greeting, and visit tracking for your Paytm VyaparMitra counter.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SmartCounter,
});
