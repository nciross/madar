import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History as HistoryIcon, Save } from "lucide-react";
import { type FormEvent, useState } from "react";
import { ApiError, request } from "../app/api";
import { getAccessToken } from "../app/auth";
import { useText } from "../i18n";
import { when } from "../ui/format";
import { Skeleton } from "../ui/Skeleton";

type Settings = {
  azureSubscriptionId: string;
  devOpsOrganization: string;
  aiEndpoint: string | null;
  aiDeployment: string | null;
  changedBy: string;
  changedAt: string;
};

type Field = "azureSubscriptionId" | "devOpsOrganization" | "aiEndpoint" | "aiDeployment";
type Values = Record<Field, string>;

const fields: { key: Field }[] = [
  { key: "azureSubscriptionId" },
  { key: "devOpsOrganization" },
  { key: "aiEndpoint" },
  { key: "aiDeployment" },
];

const path = "/api/admin/settings";
const settingsKey = ["admin", "settings"];

const valuesOf = (settings: Settings | undefined): Values => ({
  azureSubscriptionId: settings?.azureSubscriptionId ?? "",
  devOpsOrganization: settings?.devOpsOrganization ?? "",
  aiEndpoint: settings?.aiEndpoint ?? "",
  aiDeployment: settings?.aiDeployment ?? "",
});

export function AdminPage() {
  const t = useText();
  const saved = useQuery({
    queryKey: settingsKey,
    queryFn: () => request<Settings[]>(path, getAccessToken),
    retry: (count, error) => !(error instanceof ApiError) && count < 3,
  });

  return (
    <main className="page">
      <h1>{t.admin.title}</h1>
      {saved.isPending && <Skeleton label={t.admin.loading} shape="form" />}
      {saved.isError && (
        <p className="error" role="alert">
          {saved.error instanceof ApiError && saved.error.status === 403
            ? t.admin.forbidden
            : saved.error.message}
        </p>
      )}
      {saved.data && (
        <>
          <section className="admin-card" aria-labelledby="settings-title">
            <h2 id="settings-title">{t.admin.settingsTitle}</h2>
            <p className="muted">{t.admin.settingsHint}</p>
            <SettingsForm current={saved.data[0]} />
          </section>
          <Previews />
          <History entries={saved.data} />
        </>
      )}
    </main>
  );
}

type Capacity = {
  available: boolean;
  running: number;
  waiting: number;
  ready: number;
  max: number;
  idleMinutes: number;
};

/** How whole-app previews use the sandbox pool: what runs, what waits, and the pool's size. */
function Previews() {
  const t = useText();
  const capacity = useQuery({
    queryKey: ["admin", "previews"],
    queryFn: () => request<Capacity>("/api/admin/previews", getAccessToken),
    refetchInterval: 30_000,
  });
  const data = capacity.data;
  return (
    <section className="admin-card" aria-labelledby="previews-title">
      <h2 id="previews-title">{t.admin.previews.title}</h2>
      {capacity.isPending && <Skeleton label={t.admin.previews.loading} shape="form" />}
      {capacity.isError && (
        <p className="error" role="alert">
          {capacity.error.message}
        </p>
      )}
      {data && !data.available && <p className="muted">{t.admin.previews.none}</p>}
      {data?.available && (
        <>
          <p className="muted">{t.admin.previews.hint}</p>
          <dl className="admin-figures">
            <div>
              <dt>{t.admin.previews.running}</dt>
              <dd>{data.running}</dd>
            </div>
            <div>
              <dt>{t.admin.previews.waiting}</dt>
              <dd>{data.waiting}</dd>
            </div>
            <div>
              <dt>{t.admin.previews.ready}</dt>
              <dd>{data.ready}</dd>
            </div>
            <div>
              <dt>{t.admin.previews.max}</dt>
              <dd>{data.max}</dd>
            </div>
          </dl>
          <p className="muted">{t.admin.previews.idle(data.idleMinutes)}</p>
        </>
      )}
    </section>
  );
}

function SettingsForm({ current }: { current: Settings | undefined }) {
  const t = useText();
  const [values, setValues] = useState(() => valuesOf(current));
  const [reviewing, setReviewing] = useState(false);
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: () => request<Settings>(path, getAccessToken, { method: "PUT", body: values }),
    onSuccess: () => {
      setReviewing(false);
      return queryClient.invalidateQueries({ queryKey: settingsKey });
    },
  });

  const before = valuesOf(current);
  const changes = fields.filter((field) => before[field.key] !== values[field.key]);
  const set = (key: Field) => (event: { target: { value: string } }) => {
    setReviewing(false);
    setValues((old) => ({ ...old, [key]: event.target.value.trim() }));
  };

  // These settings apply to every project, so saving first shows exactly what changes.
  function submit(event: FormEvent) {
    event.preventDefault();
    if (changes.length > 0) {
      setReviewing(true);
    }
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label htmlFor="subscription">{t.admin.fields.azureSubscriptionId}</label>
      <input
        id="subscription"
        value={values.azureSubscriptionId}
        required
        pattern="[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}"
        title={t.admin.subscriptionPattern}
        autoComplete="off"
        spellCheck={false}
        onChange={set("azureSubscriptionId")}
      />
      <label htmlFor="organization">{t.admin.fields.devOpsOrganization}</label>
      <input
        id="organization"
        value={values.devOpsOrganization}
        required
        maxLength={50}
        autoComplete="off"
        spellCheck={false}
        aria-describedby="organization-help"
        onChange={set("devOpsOrganization")}
      />
      <p id="organization-help" className="muted field-help">
        {t.admin.organizationHelp}
      </p>
      <label htmlFor="ai-endpoint">{t.admin.fields.aiEndpoint}</label>
      <input
        id="ai-endpoint"
        type="url"
        value={values.aiEndpoint}
        maxLength={200}
        autoComplete="off"
        spellCheck={false}
        aria-describedby="ai-help"
        onChange={set("aiEndpoint")}
      />
      <p id="ai-help" className="muted field-help">
        {t.admin.aiHelp}
      </p>
      <label htmlFor="ai-deployment">{t.admin.fields.aiDeployment}</label>
      <input
        id="ai-deployment"
        value={values.aiDeployment}
        maxLength={64}
        required={values.aiEndpoint !== ""}
        autoComplete="off"
        spellCheck={false}
        aria-describedby="deployment-help"
        onChange={set("aiDeployment")}
      />
      <p id="deployment-help" className="muted field-help">
        {t.admin.deploymentHelp}
      </p>

      {reviewing ? (
        <fieldset className="confirm-box" aria-labelledby="review-title">
          <h2 id="review-title">{t.admin.review}</h2>
          <dl className="changes">
            {changes.map((field) => (
              <div key={field.key}>
                <dt>{t.admin.fields[field.key]}</dt>
                <dd>
                  <del>{before[field.key] || t.common.empty}</del> →{" "}
                  <ins>{values[field.key] || t.common.empty}</ins>
                </dd>
              </div>
            ))}
          </dl>
          <div className="actions">
            <button
              type="button"
              className="button"
              disabled={save.isPending}
              onClick={() => save.mutate()}
            >
              <Save aria-hidden="true" />
              {t.admin.saveAll}
            </button>
            <button type="button" className="button-quiet" onClick={() => setReviewing(false)}>
              {t.admin.keepEditing}
            </button>
          </div>
        </fieldset>
      ) : (
        <button type="submit" className="button" disabled={changes.length === 0}>
          <Save aria-hidden="true" />
          {t.admin.reviewSave}
        </button>
      )}
      {save.isError && (
        <p className="error" role="alert">
          {save.error.message}
        </p>
      )}
      {save.isSuccess && !reviewing && <p role="status">{t.admin.saved}</p>}
    </form>
  );
}

/** Each saved version, newest first, with what changed from the one before it. */
function History({ entries }: { entries: Settings[] }) {
  const t = useText();
  return (
    <section className="history">
      <h2>
        <HistoryIcon aria-hidden="true" />
        {t.admin.history}
      </h2>
      {entries.length === 0 && <p>{t.admin.noHistory}</p>}
      <ol className="list">
        {entries.map((entry, index) => {
          const previous = entries[index + 1];
          const now = valuesOf(entry);
          const then = valuesOf(previous);
          return (
            <li key={entry.changedAt}>
              <div className="muted history-meta">
                <time dateTime={entry.changedAt}>{when(entry.changedAt)}</time>{" "}
                {t.admin.by(entry.changedBy)}
              </div>
              <dl className="changes">
                {fields
                  .filter((field) => now[field.key])
                  .map((field) => {
                    const changed = previous !== undefined && now[field.key] !== then[field.key];
                    return (
                      <div key={field.key} className={changed ? "changed" : undefined}>
                        <dt>{t.admin.fields[field.key]}</dt>
                        <dd>
                          {now[field.key]}
                          {changed && <span className="status">{t.admin.changed}</span>}
                        </dd>
                      </div>
                    );
                  })}
              </dl>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
