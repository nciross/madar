import type { FC } from "react";

type Props = { icon: FC<{ "aria-hidden"?: "true" }>; text: string };

export function Empty({ icon: Icon, text }: Props) {
  return (
    <p className="empty">
      <Icon aria-hidden="true" />
      {text}
    </p>
  );
}
