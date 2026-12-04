import { Bookmark } from "lucide-react";
import { useState } from "react";
import { text, useText } from "../i18n";
import { toast } from "../ui/Toasts";
import type { Project } from "./types";
import { useFavorite } from "./useProjects";

export function FavoriteButton({ project }: { project: Project }) {
  const t = useText();
  const favorite = useFavorite();
  const [clicked, setClicked] = useState(false);

  return (
    <button
      type="button"
      className={clicked ? "favorite favorite-clicked" : "favorite"}
      aria-pressed={project.isFavorite}
      aria-label={t.favorite.label(project.name)}
      title={project.isFavorite ? t.favorite.remove : t.favorite.add}
      disabled={favorite.isPending}
      onClick={() => {
        setClicked(true);
        favorite.mutate(project, {
          onError: (error) =>
            toast(text().favorite.failed(project.name, error.message), {
              tone: "error",
            }),
        });
      }}
    >
      <Bookmark aria-hidden="true" />
    </button>
  );
}
