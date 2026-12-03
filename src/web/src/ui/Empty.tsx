import type { LucideIcon } from "lucide-react";

export function Empty({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <p className="empty">
      <Icon aria-hidden="true" />
      {text}
    </p>
  );
}
