import { CircleCheck, CircleDashed, CircleDot, ExternalLink } from "lucide-react";
import { useText } from "../i18n";
import { WorkspaceSpot } from "../icons/MadarSpots";
import { Empty } from "../ui/Empty";
import { Skeleton } from "../ui/Skeleton";
import type { Builder, WorkItem } from "./types";
import { useView } from "./useBuilder";

const columns = [
  { state: "New", key: "todo", icon: CircleDashed },
  { state: "Active", key: "doing", icon: CircleDot },
  { state: "Done", key: "done", icon: CircleCheck },
] as const;

export function Board({ builder }: { builder: Builder }) {
  const t = useText();
  const items = useView<WorkItem[]>(builder.id, "work-items");

  if (items.isPending) {
    return <Skeleton label={t.board.loading} shape="board" />;
  }
  if (items.isError) {
    return (
      <p className="error" role="alert">
        {items.error.message}
      </p>
    );
  }
  if (items.data.length === 0) {
    return <Empty icon={WorkspaceSpot} text={t.board.empty} />;
  }

  return (
    <div className="stack">
      {builder.boardUrl && (
        <a className="more" href={builder.boardUrl} target="_blank" rel="noreferrer">
          {t.common.openInDevOps}
          <ExternalLink aria-hidden="true" />
        </a>
      )}
      <div className="board">
        {columns.map((column) => {
          const cards = items.data.filter((item) => item.state === column.state);
          return (
            <section key={column.state} className="board-column" aria-label={t.board[column.key]}>
              <h2>
                <column.icon aria-hidden="true" />
                {t.board[column.key]}
                <span className="count">{cards.length}</span>
              </h2>
              <ul className="board-cards">
                {cards.map((item) => (
                  <li key={item.id} className="board-card">
                    <strong>
                      {item.url ? (
                        <a href={item.url} target="_blank" rel="noreferrer">
                          #{item.id}
                        </a>
                      ) : (
                        `#${item.id}`
                      )}{" "}
                      {item.title}
                    </strong>
                    {item.description && <p className="muted">{item.description}</p>}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
