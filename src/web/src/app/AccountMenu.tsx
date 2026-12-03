import { ChevronDown, LogOut, SlidersHorizontal } from "lucide-react";
import { Avatar } from "./Avatar";
import { signOut } from "./auth";
import { navigate } from "./navigation";

type Props = { name: string | undefined; email: string | undefined };

const MENU = "account-menu";

/**
 * The person's menu, as in Microsoft 365: who is signed in, Preferences, then Sign out.
 * The browser's popover closes it on Escape or a click outside.
 */
export function AccountMenu({ name, email }: Props) {
  function openPreferences() {
    document.getElementById(MENU)?.hidePopover();
    navigate("/preferences");
  }

  return (
    <>
      <button
        type="button"
        className="account-button"
        popoverTarget={MENU}
        aria-label={`Account and preferences${name ? `: ${name}` : ""}`}
      >
        {name && <Avatar name={name} />}
        <span className="who-name">{name}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      <div id={MENU} popover="auto" className="account-menu">
        <div className="account-who">
          {name && <Avatar name={name} />}
          <span className="person">
            <strong>{name}</strong>
            {email && <span className="muted">{email}</span>}
          </span>
        </div>
        <div className="account-section">
          <button type="button" className="account-item" onClick={openPreferences}>
            <SlidersHorizontal aria-hidden="true" />
            Preferences
            <span className="muted account-item-hint">Layout and theme</span>
          </button>
        </div>
        <button type="button" className="account-item" onClick={signOut}>
          <LogOut aria-hidden="true" />
          Sign out
        </button>
      </div>
    </>
  );
}
