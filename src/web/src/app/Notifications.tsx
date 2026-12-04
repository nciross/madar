import { useState } from "react";
import { useText } from "../i18n";
import { NotificationsIcon } from "../icons/MadarIcons";
import { NotificationsSpot } from "../icons/MadarSpots";
import { ProjectAvatar } from "../projects/ProjectAvatar";
import { useProjects } from "../projects/useProjects";
import { navigate } from "./navigation";

const KEY = "madar:seen-shares";
const MENU = "notifications-menu";

function readSeen(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/**
 * What happened for this person: for now, the projects colleagues shared with them. The count
 * shows the ones not seen yet; closing the menu marks them seen, on this device. Only true
 * events are shown: Madar sends no other notifications yet.
 */
export function Notifications() {
  const t = useText();
  const projects = useProjects();
  const [seen, setSeen] = useState<string[]>(readSeen);
  const shared = (projects.data ?? []).filter((project) => !project.isMine);
  const fresh = shared.filter((project) => !seen.includes(project.id)).length;

  function markSeen() {
    const ids = shared.map((project) => project.id);
    localStorage.setItem(KEY, JSON.stringify(ids));
    setSeen(ids);
  }

  function openShared() {
    document.getElementById(MENU)?.hidePopover();
    navigate("/shared");
  }

  return (
    <>
      <button
        type="button"
        className="notify-button"
        popoverTarget={MENU}
        aria-label={t.notifications.label(fresh)}
        title={t.notifications.title}
      >
        <NotificationsIcon aria-hidden="true" />
        {fresh > 0 && (
          <span className="notify-count" aria-hidden="true">
            {fresh > 9 ? "9+" : fresh}
          </span>
        )}
      </button>
      <div
        id={MENU}
        popover="auto"
        className="notify-menu"
        onToggle={(event) => event.newState === "closed" && markSeen()}
      >
        <h2 className="notify-title">{t.notifications.title}</h2>
        {shared.length === 0 ? (
          <p className="muted notify-empty">
            <NotificationsSpot size={56} />
            {t.notifications.empty}
          </p>
        ) : (
          <ul className="notify-list">
            {shared.map((project) => (
              <li key={project.id}>
                <button
                  type="button"
                  className={seen.includes(project.id) ? "notify-item" : "notify-item is-new"}
                  onClick={openShared}
                >
                  <ProjectAvatar project={project} />
                  <span>
                    {t.notifications.shared(project.ownerName ?? t.common.unknown, project.name)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
