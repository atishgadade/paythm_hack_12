import { createFileRoute } from "@tanstack/react-router";
import { GST } from "@/features/vyapar/gst";
export const Route = createFileRoute("/gst")({
  head: () => ({
    meta: [
      { title: "GST & ITC Reconciliation | Paytm VyaparMitra" },
      {
        name: "description",
        content:
          "Compare purchase invoices with mock GSTR-2B data and review potential ITC discrepancies.",
      },
      { property: "og:title", content: "GST & ITC Reconciliation | Paytm VyaparMitra" },
      {
        property: "og:description",
        content:
          "Compare purchase invoices with mock GSTR-2B data and review potential ITC discrepancies.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GST,
});
