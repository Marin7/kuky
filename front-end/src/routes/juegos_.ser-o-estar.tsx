import { createFileRoute } from "@tanstack/react-router";
import { ChoiceSortListPage } from "@/components/games/ChoiceSortListPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/juegos_/ser-o-estar")({
  head: () => ({
    meta: [
      ...seo({
        title: "¿Ser o estar? — Destino: Español",
        path: "/juegos/ser-o-estar",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => <ChoiceSortListPage kind="SER_ESTAR" />,
});
