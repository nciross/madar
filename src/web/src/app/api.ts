export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Problem = { title?: string; errors?: Record<string, string[]> };

/** What went wrong and what to do, in words a person without a technical background can act on. */
export function explain(status: number, detail: string | undefined): string {
  if (status >= 500) {
    return "Something went wrong on Madar's side. Try again in a moment.";
  }
  if (status === 401) {
    return "Your session has ended. Sign in again.";
  }
  if (status === 403) {
    return "You do not have access to this.";
  }
  if (status === 404) {
    return "This was not found. It may have been removed, or it was never shared with you.";
  }
  if (status === 429) {
    return "Too many requests at once. Wait a few seconds, then try again.";
  }
  return detail ?? "The request could not be completed. Check what you entered, then try again.";
}

export async function request<T>(
  path: string,
  getToken: () => Promise<string>,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = await getToken();
  let response: Response;
  try {
    response = await fetch(path, {
      method: init.method ?? "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, "Madar could not be reached. Check your connection, then try again.");
  }

  if (!response.ok) {
    const problem = (await response.json().catch(() => ({}))) as Problem;
    const details = Object.values(problem.errors ?? {}).flat();
    throw new ApiError(response.status, explain(response.status, details[0] ?? problem.title));
  }

  // Some answers have no body.
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
