import { AppWindow, Bot } from "lucide-react";
import type { ProjectKind } from "./types";

export function KindIcon({ kind }: { kind: ProjectKind }) {
  return (
    <span className={kind === "Agent" ? "kind-icon kind-agent" : "kind-icon"}>
      {kind === "Agent" ? <Bot aria-hidden="true" /> : <AppWindow aria-hidden="true" />}
    </span>
  );
}
