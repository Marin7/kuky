import { createFileRoute } from "@tanstack/react-router";
import { OddOneOutListPage } from "@/components/games/OddOneOutListPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/juegos_/el-intruso")({
  head: () => ({
    meta: [
      ...seo({
        title: "El intruso — Destino: Español",
        path: "/juegos/el-intruso",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OddOneOutListPage,
});
