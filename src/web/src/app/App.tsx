import { InteractionStatus } from "@azure/msal-browser";
import { AuthenticatedTemplate, UnauthenticatedTemplate, useMsal } from "@azure/msal-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { AdminPage } from "../admin/AdminPage";
import { Loader } from "../brand/Loader";
import { Logo } from "../brand/Logo";
import { HelpPage } from "../help/HelpPage";
import { useText } from "../i18n";
import { AdministrationIcon, WorkspaceIcon } from "../icons/MadarIcons";
import { PreferencesPage } from "../preferences/PreferencesPage";
import { storedLayout } from "../ui/Layout";
import { Skeleton } from "../ui/Skeleton";
import { Toasts } from "../ui/Toasts";
import { useMedia } from "../ui/useMedia";
import { sections } from "../workspace/sections";
import { Workspace } from "../workspace/Workspace";
import { AccountMenu } from "./AccountMenu";
import { request } from "./api";
import { getAccessToken } from "./auth";
import { NotFoundPage } from "./NotFoundPage";
import { Notifications } from "./Notifications";
import { Link, usePath } from "./navigation";
import { Welcome } from "./Welcome";

// The studio brings a compiler with it, so it loads only when it is opened.
const BuilderPage = lazy(() => import("../builder/BuilderPage"));

export function App() {
  const { inProgress } = useMsal();
  const t = useText();
  // While sign-in starts or comes back from Microsoft, neither view can show yet: the same
  // loader as everywhere else holds the page, as the one in index.html did before the app loaded.
  if (inProgress === InteractionStatus.Startup || inProgress === InteractionStatus.HandleRedirect) {
    return (
      <div className="boot">
        <Loader label={t.common.loading} />
      </div>
    );
  }

  return (
    <>
      <AuthenticatedTemplate>
        <SignedIn />
      </AuthenticatedTemplate>
      <UnauthenticatedTemplate>
        <Welcome />
      </UnauthenticatedTemplate>
    </>
  );
}

function SignedIn() {
  const { instance } = useMsal();
  const account = instance.getActiveAccount();
  // Hides the link only. The API decides who is an administrator.
  const isAdmin = account?.idTokenClaims?.roles?.includes("Madar.Admin") ?? false;
  const path = usePath();
  const onAdminPage = path === "/admin";
  const onPreferences = path === "/preferences";
  const onHelp = path === "/help";
  const project = /^\/projects\/([0-9a-f-]{36})(\/[a-z]+)?$/.exec(path);
  // The workspace's own addresses: its home and its sections. Anything else is not found.
  const onWorkspace = path === "/" || sections.some((section) => section.path === path);
  const notFound = !project && !onAdminPage && !onPreferences && !onHelp && !onWorkspace;
  // With the sidebar layout on a wide screen, the workspace shows the person's menu at its foot.
  const wide = useMedia("(min-width: 60rem)");
  const accountInSidebar = onWorkspace && wide && storedLayout() === "sidebar";
  // With the top layout on a wide screen, the sections share the header's one line.
  const navInBar = onWorkspace && wide && storedLayout() === "top";
  const [barSlot, setBarSlot] = useState<HTMLElement | null>(null);
  const t = useText();

  // Lets colleagues find this person when they share a project.
  useEffect(() => {
    request<void>("/api/me", getAccessToken, { method: "PUT" }).catch(console.error);
  }, []);

  return (
    <>
      <header className="bar">
        <Link className="brand" to="/">
          <Logo />
        </Link>
        {navInBar && <div ref={setBarSlot} className="bar-slot" />}
        {/* One destination needs no menu; the sections in the header already lead home. */}
        {isAdmin && !navInBar && (
          <nav className="nav" aria-label={t.nav.main}>
            <Link to="/" current={onWorkspace} label={t.nav.workspace}>
              <WorkspaceIcon aria-hidden="true" />
              <span>{t.nav.workspace}</span>
            </Link>
            <Link to="/admin" current={onAdminPage} label={t.nav.administration}>
              <AdministrationIcon aria-hidden="true" />
              <span>{t.nav.administration}</span>
            </Link>
          </nav>
        )}
        <Notifications />
        {!accountInSidebar && (
          <AccountMenu
            name={account?.name}
            email={account?.username}
            isAdmin={isAdmin}
            placement="bar"
          />
        )}
      </header>
      {project?.[1] ? (
        <Suspense fallback={<Skeleton label={t.studio.loading} shape="studio" />}>
          <BuilderPage projectId={project[1]} tab={project[2] ?? ""} isAdmin={isAdmin} />
        </Suspense>
      ) : onAdminPage ? (
        <AdminPage />
      ) : onPreferences ? (
        <PreferencesPage />
      ) : onHelp ? (
        <HelpPage />
      ) : notFound ? (
        <NotFoundPage />
      ) : (
        <Workspace
          userName={account?.name}
          email={account?.username}
          isAdmin={isAdmin}
          accountInSidebar={accountInSidebar}
          barSlot={navInBar ? barSlot : null}
        />
      )}
      <Toasts />
    </>
  );
}
