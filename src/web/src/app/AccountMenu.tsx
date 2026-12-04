import { ChevronDown, CircleHelp, LogOut, Settings } from "lucide-react";
import { useText } from "../i18n";
import { PreferencesIcon } from "../icons/MadarIcons";
import { Avatar } from "./Avatar";
import { signOut } from "./auth";
import { navigate } from "./navigation";

type Props = {
  name: string | undefined;
  email: string | undefined;
  isAdmin: boolean;
  /** In the header, or at the foot of the sidebar when the person chose the sidebar layout. */
  placement: "bar" | "side";
};

/**
 * The person's menu, as in Microsoft 365: only their avatar shows; the menu says who is signed in,
 * then Preferences, Administration for administrators, Help, and Sign out.
 * The browser's popover closes it on Escape or a click outside.
 */
export function AccountMenu({ name, email, isAdmin, placement }: Props) {
  const t = useText();
  const id = `account-menu-${placement}`;

  function open(path: string) {
    document.getElementById(id)?.hidePopover();
    navigate(path);
  }

  return (
    <div className={`account account-${placement}`}>
      <button
        type="button"
        className="account-button"
        popoverTarget={id}
        aria-label={t.account.menu(name)}
        title={name}
      >
        {name && <Avatar name={name} />}
        {placement === "bar" && <ChevronDown aria-hidden="true" />}
      </button>
      <div id={id} popover="auto" className="account-menu">
        <div className="account-who">
          {name && <Avatar name={name} />}
          <span className="person">
            <strong>{name}</strong>
            {email && <span className="muted">{email}</span>}
          </span>
        </div>
        <div className="account-section">
          <button type="button" className="account-item" onClick={() => open("/preferences")}>
            <PreferencesIcon aria-hidden="true" />
            {t.account.preferences}
            <span className="muted account-item-hint">{t.account.preferencesHint}</span>
          </button>
          {/* Hides the entry only. The API decides who is an administrator. */}
          {isAdmin && (
            <button type="button" className="account-item" onClick={() => open("/admin")}>
              <Settings aria-hidden="true" />
              {t.nav.administration}
            </button>
          )}
          <button type="button" className="account-item" onClick={() => open("/help")}>
            <CircleHelp aria-hidden="true" />
            {t.account.help}
            <span className="muted account-item-hint">{t.account.helpHint}</span>
          </button>
        </div>
        <button type="button" className="account-item" onClick={signOut}>
          <LogOut className="flip-rtl" aria-hidden="true" />
          {t.account.signOut}
        </button>
      </div>
    </div>
  );
}
