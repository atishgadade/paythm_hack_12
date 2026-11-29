import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/features/vyapar/settings";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Merchant Settings | Paytm VyaparMitra" },
      {
        name: "description",
        content: "Manage your shop profile, language preference and notification settings.",
      },
      { property: "og:title", content: "Merchant Settings | Paytm VyaparMitra" },
      {
        property: "og:description",
        content: "Manage your shop profile, language preference and notification settings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Settings,
});
