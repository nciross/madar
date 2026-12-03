import { CircleCheck, CircleDashed, CircleDot, ExternalLink, ListTodo } from "lucide-react";
import { Empty } from "../ui/Empty";
import { Skeleton } from "../ui/Skeleton";
import type { Builder, WorkItem } from "./types";
import { useView } from "./useBuilder";

const columns = [
  { state: "New", title: "To do", icon: CircleDashed },
  { state: "Active", title: "Doing", icon: CircleDot },
  { state: "Done", title: "Done", icon: CircleCheck },
] as const;

export function Board({ builder }: { builder: Builder }) {
  const items = useView<WorkItem[]>(builder.id, "work-items");

  if (items.isPending) {
    return <Skeleton label="Loading the board" />;
  }
  if (items.isError) {
    return (
      <p className="error" role="alert">
        {items.error.message}
      </p>
    );
  }
  if (items.data.length === 0) {
    return <Empty icon={ListTodo} text="Tasks appear here when the builder plans your request." />;
  }

  return (
    <div className="stack">
      {builder.boardUrl && (
        <a className="more" href={builder.boardUrl} target="_blank" rel="noreferrer">
          Open in Azure DevOps
          <ExternalLink aria-hidden="true" />
        </a>
      )}
      <div className="board">
        {columns.map((column) => {
          const cards = items.data.filter((item) => item.state === column.state);
          return (
            <section key={column.state} className="board-column" aria-label={column.title}>
              <h2>
                <column.icon aria-hidden="true" />
                {column.title}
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
