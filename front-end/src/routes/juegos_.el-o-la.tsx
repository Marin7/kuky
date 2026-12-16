import { createFileRoute } from "@tanstack/react-router";
import { ChoiceSortListPage } from "@/components/games/ChoiceSortListPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/juegos_/el-o-la")({
  head: () => ({
    meta: [
      ...seo({
        title: "¿El o la? — Destino: Español",
        path: "/juegos/el-o-la",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => <ChoiceSortListPage kind="GENDER" />,
});
