import { Bookmark } from "lucide-react";
import { useState } from "react";
import type { Project } from "./types";
import { useFavorite } from "./useProjects";

export function FavoriteButton({ project }: { project: Project }) {
  const favorite = useFavorite();
  const [clicked, setClicked] = useState(false);

  return (
    <button
      type="button"
      className={clicked ? "favorite favorite-clicked" : "favorite"}
      aria-pressed={project.isFavorite}
      aria-label={`Favorite ${project.name}`}
      title={
        favorite.isError
          ? "Could not be saved. Try again."
          : project.isFavorite
            ? "Remove from favorites"
            : "Add to favorites"
      }
      disabled={favorite.isPending}
      onClick={() => {
        setClicked(true);
        favorite.mutate(project);
      }}
    >
      <Bookmark aria-hidden="true" />
    </button>
  );
}
