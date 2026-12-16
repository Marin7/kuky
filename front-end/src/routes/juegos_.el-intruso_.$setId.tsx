import { createFileRoute } from "@tanstack/react-router";
import { OddOneOutGamePage } from "@/components/games/OddOneOutGamePage";
import { seo } from "@/lib/seo";

// The trailing `_` in the file name keeps this page from nesting inside the list page.
export const Route = createFileRoute("/juegos_/el-intruso_/$setId")({
  head: () => ({
    meta: [
      ...seo({
        title: "El intruso — Destino: Español",
        path: "/juegos/el-intruso",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OddOneOutPlayPage,
});

function OddOneOutPlayPage() {
  const { setId } = Route.useParams();
  return <OddOneOutGamePage setId={setId} />;
}
