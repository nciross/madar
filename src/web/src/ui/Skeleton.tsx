/**
 * Holds the place of what is loading with grey shapes of what is coming, so the page keeps its
 * layout and the person sees where things will be. A soft shimmer runs across, unless motion is
 * reduced. The logo's loader is kept for the very first load of the app.
 */
export type SkeletonShape = "rows" | "studio" | "chat" | "form" | "board" | "preview" | "text";

type Props = { label: string; shape?: SkeletonShape };

const four = ["a", "b", "c", "d"];

export function Skeleton({ label, shape = "rows" }: Props) {
  return (
    <div className={`skeleton skeleton-${shape}`} role="status" aria-label={label}>
      {shape === "rows" &&
        four.map((key) => (
          <span key={key} className="skeleton-row">
            <span className="bone bone-avatar" />
            <span className="skeleton-lines">
              <span className="bone bone-line" />
              <span className="bone bone-line bone-short" />
            </span>
          </span>
        ))}

      {shape === "chat" && <ChatBones />}

      {shape === "studio" && (
        <>
          <span className="skeleton-pane">
            <ChatBones />
          </span>
          <span className="skeleton-pane">
            <span className="bone bone-block" />
          </span>
        </>
      )}

      {shape === "form" &&
        four.map((key) => (
          <span key={key} className="skeleton-field">
            <span className="bone bone-line bone-short" />
            <span className="bone bone-input" />
          </span>
        ))}

      {shape === "board" &&
        ["todo", "doing", "done"].map((column) => (
          <span key={column} className="skeleton-column">
            <span className="bone bone-line bone-short" />
            <span className="bone bone-card" />
            <span className="bone bone-card" />
          </span>
        ))}

      {shape === "preview" && <span className="bone bone-block" />}

      {shape === "text" && four.map((key) => <span key={key} className="bone bone-line" />)}
    </div>
  );
}

/** The studio's conversation: bubbles from both sides. */
function ChatBones() {
  return (
    <span className="skeleton-chat">
      <span className="bone bone-bubble bone-mine" />
      <span className="bone bone-bubble" />
      <span className="bone bone-bubble bone-tall" />
      <span className="bone bone-bubble bone-mine" />
    </span>
  );
}
