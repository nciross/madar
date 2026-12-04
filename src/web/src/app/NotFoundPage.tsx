import { ArrowLeft } from "lucide-react";
import { useText } from "../i18n";
import { NotFoundSpot } from "../icons/MadarSpots";
import { Link } from "./navigation";

/** An address Madar does not know: say so plainly, and lead back to the workspace. */
export function NotFoundPage() {
  const t = useText();
  return (
    <main className="page not-found">
      <NotFoundSpot size={120} />
      <h1>{t.notFound.title}</h1>
      <p className="muted">{t.notFound.text}</p>
      <Link to="/" className="button">
        <ArrowLeft className="flip-rtl" aria-hidden="true" />
        {t.notFound.back}
      </Link>
    </main>
  );
}
