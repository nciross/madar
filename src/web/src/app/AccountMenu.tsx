import { ChevronDown, LogOut } from "lucide-react";
import { ThemeSwitch } from "../ui/Theme";
import { Avatar } from "./Avatar";
import { signOut } from "./auth";

type Props = { name: string | undefined; email: string | undefined };

/**
 * The person's menu, as in Microsoft 365: who is signed in, the theme, then Sign out.
 * The browser's popover closes it on Escape or a click outside.
 */
export function AccountMenu({ name, email }: Props) {
  return (
    <>
      <button
        type="button"
        className="account-button"
        popoverTarget="account-menu"
        aria-label={`Account and theme${name ? `: ${name}` : ""}`}
      >
        {name && <Avatar name={name} />}
        <span className="who-name">{name}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      <div id="account-menu" popover="auto" className="account-menu">
        <div className="account-who">
          {name && <Avatar name={name} />}
          <span className="person">
            <strong>{name}</strong>
            {email && <span className="muted">{email}</span>}
          </span>
        </div>
        <div className="account-section">
          <span className="account-label">Theme</span>
          <ThemeSwitch />
        </div>
        <button type="button" className="account-item" onClick={signOut}>
          <LogOut aria-hidden="true" />
          Sign out
        </button>
      </div>
    </>
  );
}
