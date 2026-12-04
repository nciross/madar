import { ExternalLink, FileCode, GitCommitHorizontal } from "lucide-react";
import { useState } from "react";
import { useText } from "../i18n";
import { CodeIcon } from "../icons/MadarIcons";
import { Empty } from "../ui/Empty";
import { when } from "../ui/format";
import { Skeleton } from "../ui/Skeleton";
import { Switch } from "../ui/Switch";
import type { Builder, Commit } from "./types";
import { useView } from "./useBuilder";

type SourceFile = { path: string; content: string };

/** What people usually look for: the application, not its tooling. */
const isApplication = (path: string) => path.startsWith("src/") || path.startsWith("tests/");

export function Code({ builder }: { builder: Builder }) {
  const t = useText();
  const files = useView<string[]>(builder.id, "files");
  const commits = useView<Commit[]>(builder.id, "commits");
  const [path, setPath] = useState<string>();
  const [everything, setEverything] = useState(false);
  const file = useView<SourceFile>(
    builder.id,
    `file?path=${encodeURIComponent(path ?? "")}`,
    path !== undefined,
  );

  if (files.isPending) {
    return <Skeleton label={t.code.loading} />;
  }
  if (files.isError) {
    return (
      <p className="error" role="alert">
        {files.error.message}
      </p>
    );
  }
  if (files.data.length === 0) {
    return <Empty icon={CodeIcon} text={t.code.empty} />;
  }

  return (
    <div className="stack">
      <div className="toolbar">
        <Switch label={t.code.allFiles} checked={everything} onChange={setEverything} />
        {builder.repositoryUrl && (
          <a className="more" href={builder.repositoryUrl} target="_blank" rel="noreferrer">
            {t.common.openInDevOps}
            <ExternalLink aria-hidden="true" />
          </a>
        )}
      </div>
      <div className="code">
        <ul className="file-list" aria-label={t.code.files}>
          {files.data
            .filter((candidate) => everything || isApplication(candidate))
            .map((candidate) => (
              <li key={candidate}>
                <button
                  type="button"
                  className="file"
                  aria-pressed={candidate === path}
                  title={candidate}
                  onClick={() => setPath(candidate)}
                >
                  <FileCode aria-hidden="true" />
                  <span>
                    {candidate.slice(candidate.lastIndexOf("/") + 1)}
                    <span className="file-folder">
                      {candidate.slice(0, Math.max(candidate.lastIndexOf("/"), 0))}
                    </span>
                  </span>
                </button>
              </li>
            ))}
        </ul>
        <section className="file-content" aria-label={t.code.content}>
          {!path && <p className="muted">{t.code.choose}</p>}
          {path && file.isPending && <Skeleton label={t.code.loadingFile} shape="text" />}
          {file.isError && (
            <p className="error" role="alert">
              {file.error.message}
            </p>
          )}
          {path && file.data && (
            <>
              <h3>{path}</h3>
              {/* biome-ignore lint/a11y/noNoninteractiveTabindex: lets the keyboard scroll the code */}
              <pre tabIndex={0}>
                <code>{file.data.content}</code>
              </pre>
            </>
          )}
        </section>
      </div>
      <section className="stack" aria-labelledby="history">
        <h2 id="history">
          <GitCommitHorizontal aria-hidden="true" />
          {t.code.history}
        </h2>
        <ol className="list">
          {commits.data?.map((commit) => (
            <li key={commit.id}>
              {commit.message}
              <div className="muted">
                {commit.url ? (
                  <a href={commit.url} target="_blank" rel="noreferrer">
                    {commit.id}
                  </a>
                ) : (
                  <code>{commit.id}</code>
                )}{" "}
                {t.code.by(commit.author)} <time dateTime={commit.at}>{when(commit.at)}</time>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
