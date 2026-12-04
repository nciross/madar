import { ChevronDown } from "lucide-react";
import { useText } from "../i18n";
import { AdministrationIcon, HelpIcon, PreferencesIcon, SignOutIcon } from "../icons/MadarIcons";
import { Avatar } from "./Avatar";
import { signOut } from "./auth";
import { navigate, usePath } from "./navigation";

type Props = {
  name: string | undefined;
  email: string | undefined;
  isAdmin: boolean;
  /** In the header, or at the foot of the sidebar when the person chose the sidebar layout. */
  placement: "bar" | "side";
};

/**
 * The person's menu, as in Microsoft 365: their avatar in the header, avatar and name in the
 * sidebar; the menu says who is signed in,
 * then Preferences, Administration for administrators, Help, and Sign out.
 * The browser's popover closes it on Escape or a click outside.
 */
export function AccountMenu({ name, email, isAdmin, placement }: Props) {
  const t = useText();
  const id = `account-menu-${placement}`;
  const path = usePath();
  const here = (target: string) => (path === target ? "page" : undefined);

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
        {/* In the sidebar there is room for the name; folded to icons, the avatar alone. */}
        {placement === "side" && name && <span className="account-name">{name}</span>}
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
          <button
            type="button"
            className="account-item"
            aria-current={here("/preferences")}
            onClick={() => open("/preferences")}
          >
            <PreferencesIcon aria-hidden="true" />
            {t.account.preferences}
          </button>
          {/* Hides the entry only. The API decides who is an administrator. */}
          {isAdmin && (
            <button
              type="button"
              className="account-item"
              aria-current={here("/admin")}
              onClick={() => open("/admin")}
            >
              <AdministrationIcon aria-hidden="true" />
              {t.nav.administration}
            </button>
          )}
          <button
            type="button"
            className="account-item"
            aria-current={here("/help")}
            onClick={() => open("/help")}
          >
            <HelpIcon aria-hidden="true" />
            {t.account.help}
          </button>
        </div>
        <button type="button" className="account-item" onClick={signOut}>
          <SignOutIcon className="flip-rtl" aria-hidden="true" />
          {t.account.signOut}
        </button>
      </div>
    </div>
  );
}
