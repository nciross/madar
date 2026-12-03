import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "../app/api";
import { getAccessToken } from "../app/auth";
import type { Project } from "./types";

const key = ["projects"];

export function useProjects() {
  return useQuery({
    queryKey: key,
    queryFn: () => request<Project[]>("/api/projects", getAccessToken),
  });
}

export function useRefreshProjects() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: key, exact: true });
}

export function useLive() {
  const refresh = useRefreshProjects();
  return useMutation({
    mutationFn: ({ id, liveSince }: Project) =>
      request<void>(`/api/projects/${id}/live`, getAccessToken, {
        method: liveSince ? "DELETE" : "PUT",
      }),
    onSuccess: refresh,
  });
}

export function useFavorite() {
  const refresh = useRefreshProjects();
  return useMutation({
    mutationFn: ({ id, isFavorite }: Project) =>
      request<void>(`/api/projects/${id}/favorite`, getAccessToken, {
        method: isFavorite ? "DELETE" : "PUT",
      }),
    onSuccess: refresh,
  });
}
