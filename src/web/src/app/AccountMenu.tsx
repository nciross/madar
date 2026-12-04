import { ChevronDown, LogOut, SlidersHorizontal } from "lucide-react";
import { useText } from "../i18n";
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
  const t = useText();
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
        aria-label={t.account.menu(name)}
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
            {t.account.preferences}
            <span className="muted account-item-hint">{t.account.preferencesHint}</span>
          </button>
        </div>
        <button type="button" className="account-item" onClick={signOut}>
          <LogOut className="flip-rtl" aria-hidden="true" />
          {t.account.signOut}
        </button>
      </div>
    </>
  );
}
