import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserMinus, UserPlus, Users } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Avatar } from "../app/Avatar";
import { request } from "../app/api";
import { getAccessToken } from "../app/auth";
import type { Share } from "./types";

export function Sharing({ projectId }: { projectId: string }) {
  const [email, setEmail] = useState("");
  const queryClient = useQueryClient();
  const path = `/api/projects/${projectId}/shares`;
  const key = ["projects", projectId, "shares"];
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  const shares = useQuery({
    queryKey: key,
    queryFn: () => request<Share[]>(path, getAccessToken),
  });
  const add = useMutation({
    mutationFn: () =>
      request<Share>(path, getAccessToken, { method: "POST", body: { email: email.trim() } }),
    onSuccess: () => {
      setEmail("");
      return refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (userId: string) =>
      request<void>(`${path}/${encodeURIComponent(userId)}`, getAccessToken, { method: "DELETE" }),
    onSuccess: refresh,
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    add.mutate();
  }

  return (
    <section className="sharing">
      <h3>
        <Users aria-hidden="true" />
        Shared with
      </h3>
      {shares.isPending && <p>Loading people…</p>}
      {shares.data?.length === 0 && <p className="muted">Only you can see this project.</p>}
      <ul className="people">
        {shares.data?.map((person) => (
          <li key={person.userId}>
            <Avatar name={person.name} />
            <span className="person">
              {person.name}
              <span className="muted">{person.email}</span>
            </span>
            <button
              type="button"
              className="icon-button"
              title="Remove"
              aria-label={`Stop sharing with ${person.name}`}
              disabled={remove.isPending}
              onClick={() => remove.mutate(person.userId)}
            >
              <UserMinus aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <form className="share-form" onSubmit={submit}>
        <label htmlFor="share-email">Colleague's email</label>
        <input
          id="share-email"
          type="email"
          required
          value={email}
          autoComplete="off"
          onChange={(event) => setEmail(event.target.value)}
        />
        <button type="submit" className="button" disabled={add.isPending}>
          <UserPlus aria-hidden="true" />
          Share
        </button>
      </form>
      {[shares.error, add.error, remove.error].map(
        (error) =>
          error && (
            <p key={error.message} className="error" role="alert">
              {error.message}
            </p>
          ),
      )}
    </section>
  );
}
