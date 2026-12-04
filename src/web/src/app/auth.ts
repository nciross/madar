import {
  InteractionRequiredAuthError,
  type IPublicClientApplication,
  PublicClientApplication,
} from "@azure/msal-browser";

type ClientConfig = {
  tenantId: string;
  clientId: string;
  scope: string;
  previewOrigin?: string | null;
};

let msal: IPublicClientApplication;
let scopes: string[];
let preview: string | null = null;

/** The preview host's origin, or null when the preview runs in a sandboxed frame on Madar's own origin. */
export const previewOrigin = () => preview;

export async function createAuth(): Promise<IPublicClientApplication> {
  const response = await fetch("/api/config");
  if (!response.ok) {
    throw new Error(`Could not load the sign-in configuration (${response.status})`);
  }

  const config = (await response.json()) as ClientConfig;
  if (!config.tenantId || !config.clientId || !config.scope) {
    throw new Error("AzureAd:TenantId, AzureAd:ClientId and AzureAd:Scope are not configured");
  }

  scopes = [config.scope];
  preview = config.previewOrigin ?? null;
  msal = new PublicClientApplication({
    auth: {
      clientId: config.clientId,
      authority: `https://login.microsoftonline.com/${config.tenantId}`,
      redirectUri: window.location.origin,
      // After signing out, back to Madar's sign-in page rather than Microsoft's "signed out" page.
      postLogoutRedirectUri: window.location.origin,
    },
    cache: { cacheLocation: "sessionStorage" },
  });
  await msal.initialize();
  await msal.handleRedirectPromise();
  msal.setActiveAccount(msal.getActiveAccount() ?? msal.getAllAccounts()[0] ?? null);
  return msal;
}

export const signIn = () => msal.loginRedirect({ scopes });

/** Signs the current account out and comes back to Madar's sign-in page. */
export const signOut = () =>
  msal.logoutRedirect({
    account: msal.getActiveAccount(),
    postLogoutRedirectUri: window.location.origin,
  });

export async function getAccessToken(): Promise<string> {
  try {
    return (await msal.acquireTokenSilent({ scopes })).accessToken;
  } catch (error) {
    if (error instanceof InteractionRequiredAuthError) {
      await signIn();
    }
    throw error;
  }
}
