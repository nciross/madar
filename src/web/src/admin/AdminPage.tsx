import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History as HistoryIcon, Save } from "lucide-react";
import { type FormEvent, useState } from "react";
import { ApiError, request } from "../app/api";
import { getAccessToken } from "../app/auth";
import { Skeleton } from "../ui/Skeleton";

type Settings = {
  azureSubscriptionId: string;
  devOpsOrganization: string;
  aiEndpoint: string | null;
  aiDeployment: string | null;
  changedBy: string;
  changedAt: string;
};

const path = "/api/admin/settings";
const settingsKey = ["admin", "settings"];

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
  const [subscription, setSubscription] = useState(current?.azureSubscriptionId ?? "");
  const [organization, setOrganization] = useState(current?.devOpsOrganization ?? "");
  const [aiEndpoint, setAiEndpoint] = useState(current?.aiEndpoint ?? "");
  const [aiDeployment, setAiDeployment] = useState(current?.aiDeployment ?? "");
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: () =>
      request<Settings>(path, getAccessToken, {
        method: "PUT",
        body: {
          azureSubscriptionId: subscription,
          devOpsOrganization: organization,
          aiEndpoint,
          aiDeployment,
        },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: settingsKey }),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label htmlFor="subscription">Azure subscription ID</label>
      <input
        id="subscription"
        value={subscription}
        required
        pattern="[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}"
        title="A subscription ID such as 11111111-1111-1111-1111-111111111111"
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => setSubscription(event.target.value.trim())}
      />
      <label htmlFor="organization">Azure DevOps organization</label>
      <input
        id="organization"
        value={organization}
        required
        maxLength={50}
        autoComplete="off"
        spellCheck={false}
        aria-describedby="organization-help"
        onChange={(event) => setOrganization(event.target.value.trim())}
      />
      <p id="organization-help" className="muted">
        The name after dev.azure.com/
      </p>
      <label htmlFor="ai-endpoint">Azure AI Foundry address</label>
      <input
        id="ai-endpoint"
        type="url"
        value={aiEndpoint}
        maxLength={200}
        autoComplete="off"
        spellCheck={false}
        aria-describedby="ai-help"
        onChange={(event) => setAiEndpoint(event.target.value.trim())}
      />
      <p id="ai-help" className="muted">
        Such as https://name.openai.azure.com. Madar signs in with its own identity, so there is no
        key to enter.
      </p>
      <label htmlFor="ai-deployment">Model deployment</label>
      <input
        id="ai-deployment"
        value={aiDeployment}
        maxLength={64}
        required={aiEndpoint !== ""}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => setAiDeployment(event.target.value.trim())}
      />
      <button type="submit" className="button" disabled={save.isPending}>
        <Save aria-hidden="true" />
        Save settings
      </button>
      {save.isError && (
        <p className="error" role="alert">
          {save.error.message}
        </p>
      )}
      {save.isSuccess && <p role="status">Settings saved.</p>}
    </form>
  );
}

function History({ entries }: { entries: Settings[] }) {
  return (
    <section className="history">
      <h2>
        <HistoryIcon aria-hidden="true" />
        Change history
      </h2>
      {entries.length === 0 && <p>No settings saved yet.</p>}
      <ol className="list">
        {entries.map((entry) => (
          <li key={entry.changedAt}>
            <strong>{entry.devOpsOrganization}</strong>
            <div>{entry.azureSubscriptionId}</div>
            {entry.aiEndpoint && (
              <div>
                {entry.aiEndpoint}, {entry.aiDeployment}
              </div>
            )}
            <div className="muted">
              {new Date(entry.changedAt).toLocaleString()} by {entry.changedBy}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
