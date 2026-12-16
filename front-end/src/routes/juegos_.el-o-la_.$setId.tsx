import { createFileRoute } from "@tanstack/react-router";
import { ChoiceSortGamePage } from "@/components/games/ChoiceSortGamePage";
import { seo } from "@/lib/seo";

// The trailing `_` in the file name keeps this page from nesting inside the list page.
export const Route = createFileRoute("/juegos_/el-o-la_/$setId")({
  head: () => ({
    meta: [
      ...seo({
        title: "¿El o la? — Destino: Español",
        path: "/juegos/el-o-la",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: GenderSortPlayPage,
});

function GenderSortPlayPage() {
  const { setId } = Route.useParams();
  return <ChoiceSortGamePage kind="GENDER" setId={setId} />;
}
