import { text } from "../i18n";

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
  const { errors } = text();
  if (status >= 500) {
    return errors.server;
  }
  if (status === 401) {
    return errors.session;
  }
  if (status === 403) {
    return errors.forbidden;
  }
  if (status === 404) {
    return errors.notFound;
  }
  if (status === 429) {
    return errors.tooMany;
  }
  return detail ?? errors.invalid;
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
    throw new ApiError(0, text().errors.unreachable);
  }

  if (!response.ok) {
    const problem = (await response.json().catch(() => ({}))) as Problem;
    const details = Object.values(problem.errors ?? {}).flat();
    throw new ApiError(response.status, explain(response.status, details[0] ?? problem.title));
  }

  // Some answers have no body.
  const body = await response.text();
  return (body ? JSON.parse(body) : undefined) as T;
}
