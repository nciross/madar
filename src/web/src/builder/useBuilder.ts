import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { request } from "../app/api";
import { getAccessToken } from "../app/auth";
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
