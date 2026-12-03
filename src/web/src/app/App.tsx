import { AuthenticatedTemplate, UnauthenticatedTemplate, useMsal } from "@azure/msal-react";
import { LayoutDashboard, LogOut, Settings } from "lucide-react";
import { lazy, Suspense, useEffect } from "react";
import { AdminPage } from "../admin/AdminPage";
import { Logo } from "../brand/Logo";
import { Skeleton } from "../ui/Skeleton";
import { ThemeSwitch } from "../ui/Theme";
import { Toasts } from "../ui/Toasts";
import { Workspace } from "../workspace/Workspace";
import { Avatar } from "./Avatar";
import { request } from "./api";
import { getAccessToken, signOut } from "./auth";
import { Link, usePath } from "./navigation";
import { Welcome } from "./Welcome";

// The builder brings a compiler with it, so it loads only when it is opened.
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
          <nav className="nav" aria-label="Main">
            <Link to="/" current={!onAdminPage} label="Workspace">
              <LayoutDashboard aria-hidden="true" />
              <span>Workspace</span>
            </Link>
            <Link to="/admin" current={onAdminPage} label="Administration">
              <Settings aria-hidden="true" />
              <span>Administration</span>
            </Link>
          </nav>
        )}
        <ThemeSwitch />
        <span className="who">
          {account?.name && <Avatar name={account.name} />}
          <span className="who-name">{account?.name}</span>
        </span>
        <button type="button" className="bar-button" aria-label="Sign out" onClick={signOut}>
          <LogOut aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </header>
      {project?.[1] ? (
        <Suspense fallback={<Skeleton label="Loading the builder" />}>
          <BuilderPage projectId={project[1]} tab={project[2] ?? ""} isAdmin={isAdmin} />
        </Suspense>
      ) : onAdminPage ? (
        <AdminPage />
      ) : (
        <Workspace userName={account?.name} />
      )}
      <Toasts />
    </>
  );
}
