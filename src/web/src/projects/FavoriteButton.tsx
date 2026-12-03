import { Bookmark } from "lucide-react";
import { useState } from "react";
import { toast } from "../ui/Toasts";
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
      title={project.isFavorite ? "Remove from favorites" : "Add to favorites"}
      disabled={favorite.isPending}
      onClick={() => {
        setClicked(true);
        favorite.mutate(project, {
          onError: (error) =>
            toast(`${project.name} could not be saved as a favorite. ${error.message}`, {
              tone: "error",
            }),
        });
      }}
    >
      <Bookmark aria-hidden="true" />
    </button>
  );
}
