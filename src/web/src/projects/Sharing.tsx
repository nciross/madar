import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserMinus, UserPlus, Users } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Avatar } from "../app/Avatar";
import { request } from "../app/api";
import { getAccessToken } from "../app/auth";
import { toast } from "../ui/Toasts";
import type { Share } from "./types";

type Props = { projectId: string; projectName: string };

export function Sharing({ projectId, projectName }: Props) {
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
    mutationFn: (address: string) =>
      request<Share>(path, getAccessToken, { method: "POST", body: { email: address } }),
    onSuccess: (person) => {
      setEmail("");
      toast(`${person.name} can now see ${projectName}.`);
      return refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (person: Share) =>
      request<void>(`${path}/${encodeURIComponent(person.userId)}`, getAccessToken, {
        method: "DELETE",
      }),
    onSuccess: (_, person) => {
      toast(`${person.name} no longer sees ${projectName}.`, {
        action: { label: "Undo", run: () => add.mutate(person.email) },
      });
      return refresh();
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    add.mutate(email.trim());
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
              title="Stop sharing"
              aria-label={`Stop sharing with ${person.name}`}
              disabled={remove.isPending}
              onClick={() => remove.mutate(person)}
            >
              <UserMinus aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <form className="share-form" onSubmit={submit}>
        <label htmlFor="share-email">Share with a colleague</label>
        <input
          id="share-email"
          type="email"
          required
          value={email}
          placeholder="name@company.com"
          autoComplete="off"
          aria-describedby="share-help"
          onChange={(event) => setEmail(event.target.value)}
        />
        <p id="share-help" className="muted field-help">
          They see the project in their workspace. They must have signed in to Madar once.
        </p>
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
