import { AuthenticatedTemplate, UnauthenticatedTemplate, useMsal } from "@azure/msal-react";
import { Settings } from "lucide-react";
import { lazy, Suspense, useEffect } from "react";
import { AdminPage } from "../admin/AdminPage";
import { Logo } from "../brand/Logo";
import { useText } from "../i18n";
import { WorkspaceIcon } from "../icons/MadarIcons";
import { PreferencesPage } from "../preferences/PreferencesPage";
import { Skeleton } from "../ui/Skeleton";
import { Toasts } from "../ui/Toasts";
import { Workspace } from "../workspace/Workspace";
import { AccountMenu } from "./AccountMenu";
import { request } from "./api";
import { getAccessToken } from "./auth";
import { Link, usePath } from "./navigation";
import { Welcome } from "./Welcome";

// The studio brings a compiler with it, so it loads only when it is opened.
const BuilderPage = lazy(() => import("../builder/BuilderPage"));

export function App() {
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
  const t = useText();
  const project = /^\/projects\/([0-9a-f-]{36})(\/[a-z]+)?$/.exec(path);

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
        {/* One destination needs no menu. */}
        {isAdmin && (
          <nav className="nav" aria-label={t.nav.main}>
            <Link to="/" current={!onAdminPage && !onPreferences} label={t.nav.workspace}>
              <WorkspaceIcon aria-hidden="true" />
              <span>{t.nav.workspace}</span>
            </Link>
            <Link to="/admin" current={onAdminPage} label={t.nav.administration}>
              <Settings aria-hidden="true" />
              <span>{t.nav.administration}</span>
            </Link>
          </nav>
        )}
        <AccountMenu name={account?.name} email={account?.username} />
      </header>
      {project?.[1] ? (
        <Suspense fallback={<Skeleton label={t.studio.loading} />}>
          <BuilderPage projectId={project[1]} tab={project[2] ?? ""} isAdmin={isAdmin} />
        </Suspense>
      ) : onAdminPage ? (
        <AdminPage />
      ) : onPreferences ? (
        <PreferencesPage />
      ) : (
        <Workspace userName={account?.name} />
      )}
      <Toasts />
    </>
  );
}
