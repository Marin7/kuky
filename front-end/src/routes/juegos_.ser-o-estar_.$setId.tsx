import { createFileRoute } from "@tanstack/react-router";
import { ChoiceSortGamePage } from "@/components/games/ChoiceSortGamePage";
import { seo } from "@/lib/seo";

// The trailing `_` in the file name keeps this page from nesting inside the list page.
export const Route = createFileRoute("/juegos_/ser-o-estar_/$setId")({
  head: () => ({
    meta: [
      ...seo({
        title: "¿Ser o estar? — Destino: Español",
        path: "/juegos/ser-o-estar",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SerEstarPlayPage,
});

function SerEstarPlayPage() {
  const { setId } = Route.useParams();
  return <ChoiceSortGamePage kind="SER_ESTAR" setId={setId} />;
}
