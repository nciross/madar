import { AuthenticatedTemplate, UnauthenticatedTemplate, useMsal } from "@azure/msal-react";
import { AdminPage } from "../admin/AdminPage";
import { signIn, signOut } from "./auth";

export function App() {
  return (
    <>
      <AuthenticatedTemplate>
        <SignedIn />
      </AuthenticatedTemplate>
      <UnauthenticatedTemplate>
        <main className="page">
          <h1>Madar</h1>
          <p>Sign in with your company account to continue.</p>
          <button type="button" className="button" onClick={signIn}>
            Sign in
          </button>
        </main>
      </UnauthenticatedTemplate>
    </>
  );
}

function SignedIn() {
  const { instance } = useMsal();
  // Hides the link only. The API decides who is an administrator.
  const roles = instance.getActiveAccount()?.idTokenClaims?.roles ?? [];
  const isAdmin = roles.includes("Madar.Admin");
  const onAdminPage = window.location.pathname === "/admin";

  return (
    <>
      <header className="bar">
        <a className="brand" href="/">
          Madar
        </a>
        <nav className="nav">
          {isAdmin && (
            <a href="/admin" aria-current={onAdminPage ? "page" : undefined}>
              Administration
            </a>
          )}
          <button type="button" className="button-quiet" onClick={signOut}>
            Sign out
          </button>
        </nav>
      </header>
      {onAdminPage ? (
        <AdminPage />
      ) : (
        <main className="page">
          <h1>Madar</h1>
          <p>Build apps and agents from your ideas. Creating them is not available yet.</p>
        </main>
      )}
    </>
  );
}
