import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History as HistoryIcon, Save } from "lucide-react";
import { type FormEvent, useState } from "react";
import { ApiError, request } from "../app/api";
import { getAccessToken } from "../app/auth";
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

const fields: { key: Field; label: string }[] = [
  { key: "azureSubscriptionId", label: "Azure subscription ID" },
  { key: "devOpsOrganization", label: "Azure DevOps organization" },
  { key: "aiEndpoint", label: "Azure AI Foundry address" },
  { key: "aiDeployment", label: "Model deployment" },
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
  const saved = useQuery({
    queryKey: settingsKey,
    queryFn: () => request<Settings[]>(path, getAccessToken),
    retry: (count, error) => !(error instanceof ApiError) && count < 3,
  });

  return (
    <main className="page">
      <h1>Administration</h1>
      {saved.isPending && <Skeleton label="Loading settings" />}
      {saved.isError && (
        <p className="error" role="alert">
          {saved.error instanceof ApiError && saved.error.status === 403
            ? "Only Madar administrators can open this page."
            : saved.error.message}
        </p>
      )}
      {saved.data && (
        <>
          <SettingsForm current={saved.data[0]} />
          <History entries={saved.data} />
        </>
      )}
    </main>
  );
}

function SettingsForm({ current }: { current: Settings | undefined }) {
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
      <label htmlFor="subscription">Azure subscription ID</label>
      <input
        id="subscription"
        value={values.azureSubscriptionId}
        required
        pattern="[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}"
        title="A subscription ID such as 11111111-1111-1111-1111-111111111111"
        autoComplete="off"
        spellCheck={false}
        onChange={set("azureSubscriptionId")}
      />
      <label htmlFor="organization">Azure DevOps organization</label>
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
        The name after dev.azure.com/
      </p>
      <label htmlFor="ai-endpoint">Azure AI Foundry address</label>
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
        Such as https://name.openai.azure.com. Madar signs in with its own identity, so there is no
        key to enter.
      </p>
      <label htmlFor="ai-deployment">Model deployment</label>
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
        The name of the model deployment in that Azure AI Foundry resource, such as gpt-5-nano.
      </p>

      {reviewing ? (
        <fieldset className="confirm-box" aria-labelledby="review-title">
          <h2 id="review-title">These changes apply to every project</h2>
          <dl className="changes">
            {changes.map((field) => (
              <div key={field.key}>
                <dt>{field.label}</dt>
                <dd>
                  <del>{before[field.key] || "empty"}</del> →{" "}
                  <ins>{values[field.key] || "empty"}</ins>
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
              Save for every project
            </button>
            <button type="button" className="button-quiet" onClick={() => setReviewing(false)}>
              Keep editing
            </button>
          </div>
        </fieldset>
      ) : (
        <button type="submit" className="button" disabled={changes.length === 0}>
          <Save aria-hidden="true" />
          Review and save
        </button>
      )}
      {save.isError && (
        <p className="error" role="alert">
          {save.error.message}
        </p>
      )}
      {save.isSuccess && !reviewing && <p role="status">Settings saved.</p>}
    </form>
  );
}

/** Each saved version, newest first, with what changed from the one before it. */
function History({ entries }: { entries: Settings[] }) {
  return (
    <section className="history">
      <h2>
        <HistoryIcon aria-hidden="true" />
        Change history
      </h2>
      {entries.length === 0 && <p>No settings saved yet.</p>}
      <ol className="list">
        {entries.map((entry, index) => {
          const previous = entries[index + 1];
          const now = valuesOf(entry);
          const then = valuesOf(previous);
          return (
            <li key={entry.changedAt}>
              <dl className="changes">
                {fields
                  .filter((field) => now[field.key])
                  .map((field) => {
                    const changed = previous !== undefined && now[field.key] !== then[field.key];
                    return (
                      <div key={field.key} className={changed ? "changed" : undefined}>
                        <dt>{field.label}</dt>
                        <dd>
                          {now[field.key]}
                          {changed && <span className="status">changed</span>}
                        </dd>
                      </div>
                    );
                  })}
              </dl>
              <div className="muted">
                <time dateTime={entry.changedAt}>{when(entry.changedAt)}</time> by {entry.changedBy}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
