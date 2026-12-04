import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserMinus, UserPlus, Users } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Avatar } from "../app/Avatar";
import { request } from "../app/api";
import { getAccessToken } from "../app/auth";
import { text, useText } from "../i18n";
import { Skeleton } from "../ui/Skeleton";
import { toast } from "../ui/Toasts";
import type { Share } from "./types";

type Props = { projectId: string; projectName: string };

export function Sharing({ projectId, projectName }: Props) {
  const t = useText();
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
      toast(text().sharing.added(person.name, projectName));
      return refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (person: Share) =>
      request<void>(`${path}/${encodeURIComponent(person.userId)}`, getAccessToken, {
        method: "DELETE",
      }),
    onSuccess: (_, person) => {
      toast(text().sharing.removed(person.name, projectName), {
        action: { label: text().common.undo, run: () => add.mutate(person.email) },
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
        {t.sharing.title}
      </h3>
      {shares.isPending && <Skeleton label={t.sharing.loading} />}
      {shares.data?.length === 0 && <p className="muted">{t.sharing.onlyYou}</p>}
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
              title={t.sharing.stop}
              aria-label={t.sharing.stopWith(person.name)}
              disabled={remove.isPending}
              onClick={() => remove.mutate(person)}
            >
              <UserMinus aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <form className="share-form" onSubmit={submit}>
        <label htmlFor="share-email">{t.sharing.label}</label>
        <input
          id="share-email"
          type="email"
          required
          value={email}
          placeholder={t.sharing.placeholder}
          autoComplete="off"
          aria-describedby="share-help"
          onChange={(event) => setEmail(event.target.value)}
        />
        <p id="share-help" className="muted field-help">
          {t.sharing.help}
        </p>
        <button type="submit" className="button" disabled={add.isPending}>
          <UserPlus aria-hidden="true" />
          {t.sharing.share}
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
