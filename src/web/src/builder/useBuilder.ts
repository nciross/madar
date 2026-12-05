import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { request } from "../app/api";
import { getAccessToken, previewOrigin } from "../app/auth";
import { type Builder, type Conversation, isWorking } from "./types";

const POLL_MS = 1500;

const url = (id: string, view = "") => `/api/projects/${id}/builder${view}`;

export const useBuilder = (id: string) =>
  useQuery({
    queryKey: ["builder", id],
    queryFn: () => request<Builder>(url(id), getAccessToken),
  });

export function useView<T>(id: string, view: string, enabled = true) {
  return useQuery({
    queryKey: ["builder", id, view],
    queryFn: () => request<T>(url(id, `/${view}`), getAccessToken),
    enabled,
  });
}

export type PreviewVersion = {
  source: "task" | "main";
  branch: string | null;
  commit: string | null;
  running: boolean;
  saved?: { commit: string; state: "Pending" | "Ready" | "Failed" } | null;
  /** The project's whole-app sandbox; null when no sandbox pool is configured. */
  server?: PreviewServer | null;
};

export type PreviewServer = {
  state: "Unavailable" | "Starting" | "Ready" | "Waiting" | "Failed" | "Released";
  commit: string | null;
  position: number | null;
  error: string | null;
};

/**
 * Starts the project's whole app with sample data, or reports how it is doing. Asked every 6 seconds while the
 * preview is open (Madar accepts one call every 5); each call keeps the sandbox from being given back.
 */
export const usePreviewServer = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ["builder", id, "preview-server"],
    queryFn: () =>
      request<PreviewServer>(url(id, "/preview/server"), getAccessToken, { method: "POST" }),
    enabled,
    refetchInterval: 6000,
    retry: false,
    placeholderData: (previous) => previous,
  });

/** The screens bundle Madar saved for a merged commit: text to pass into the preview frame. */
export const useSavedScreens = (id: string, commit: string | undefined) =>
  useQuery({
    queryKey: ["builder", id, "preview-saved", commit],
    queryFn: async () => {
      const response = await fetch(url(id, "/preview/saved"), {
        headers: { Authorization: `Bearer ${await getAccessToken()}` },
      });
      return response.ok ? response.text() : null;
    },
    enabled: Boolean(commit),
    staleTime: Number.POSITIVE_INFINITY,
  });

/** What the preview should show: asked every second while the AI works, every 15 seconds otherwise. */
export const usePreviewVersion = (id: string) =>
  useQuery({
    queryKey: ["builder", id, "preview-version"],
    queryFn: () => request<PreviewVersion>(url(id, "/preview/version"), getAccessToken),
    refetchInterval: (query) => (query.state.data?.running ? 1000 : 15_000),
  });

/** The web sources for a commit of the task in progress, or main; the previous ones stay while the next load. */
export const usePreviewSources = <T>(
  id: string,
  commit: string | null | undefined,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ["builder", id, "preview", commit ?? "main"],
    queryFn: () =>
      request<T>(
        url(id, commit ? `/preview?commit=${encodeURIComponent(commit)}` : "/preview"),
        getAccessToken,
      ),
    enabled,
    placeholderData: (previous) => previous,
  });

/**
 * Where the preview frame comes from: the preview host, opened with a ticket for this person and project,
 * or, without a preview host, the sandboxed page on Madar's own origin. A new ticket for each new frame.
 */
export const usePreviewFrame = (id: string, round: number) =>
  useQuery({
    queryKey: ["preview-frame", id, round],
    queryFn: async () => {
      const origin = previewOrigin();
      if (!origin) {
        return "/preview/index.html";
      }
      const { ticket } = await request<{ ticket: string }>(
        url(id, "/preview/ticket"),
        getAccessToken,
        {
          method: "POST",
        },
      );
      return `${origin}/p/${encodeURIComponent(ticket)}/`;
    },
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });

export function useConversation(id: string) {
  const queryClient = useQueryClient();
  const conversation = useQuery({
    queryKey: ["builder", id, "conversation"],
    queryFn: () => request<Conversation>(url(id, "/conversation"), getAccessToken),
    refetchInterval: (query) => (isWorking(query.state.data?.run) ? POLL_MS : false),
  });

  // The builder speaks after each merged task, so that is when the other views are out of date.
  const spoken = conversation.data?.messages.length ?? 0;
  const status = conversation.data?.run?.status;
  useEffect(() => {
    queryClient.invalidateQueries({
      predicate: ({ queryKey }) =>
        queryKey[0] === "builder" && queryKey[1] === id && queryKey[2] !== "conversation",
    });
  }, [spoken, status]);

  return conversation;
}

export function useBuilderAction<T>(id: string, view: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: T) =>
      request<void>(url(id, `/${view}`), getAccessToken, { method: "POST", body }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["builder", id, "conversation"] }),
  });
}
