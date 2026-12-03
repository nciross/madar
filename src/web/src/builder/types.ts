export type Builder = {
  id: string;
  name: string;
  slug: string;
  isMine: boolean;
  hasRepository: boolean;
  connection: string;
  isLocal: boolean;
  repositoryUrl: string | null;
  boardUrl: string | null;
};

export type Message = {
  id: string;
  author: "Person" | "Builder";
  text: string;
  createdAt: string;
};

export type Run = {
  id: string;
  status: "Queued" | "Running" | "Succeeded" | "Failed" | "Cancelled";
  step: string;
  error: string | null;
  inputTokens: number;
  outputTokens: number;
  createdAt: string;
};

export type Conversation = { messages: Message[]; run: Run | null };

export type Commit = {
  id: string;
  message: string;
  author: string;
  at: string;
  url: string | null;
};

export type WorkItem = {
  id: number;
  title: string;
  description: string;
  state: "New" | "Active" | "Done";
  url: string | null;
};

export type Live = { live: { version: string; status: string; url: string | null } | null };

export type PipelineRun = {
  name: string;
  version: string;
  status: string;
  startedAt: string;
  url: string | null;
};

export const isWorking = (run: Run | null | undefined) =>
  run?.status === "Queued" || run?.status === "Running";
