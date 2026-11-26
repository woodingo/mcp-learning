import type { ApiClient } from "../../client/api-client.js";

export interface RawTask {
  id: number;
  name: string;
  description?: string;
  statusId?: number;
  prioritiesId?: number;
  typeId?: number;
  projectId?: number;
  project?: { id?: number; name?: string };
  author?: { id?: number; fullNameRu?: string };
  performer?: { id?: number; fullNameRu?: string } | null;
  performerId?: number | null;
  parentId?: number | null;
  createdAt?: string;
}

export interface TaskOutput {
  id: number;
  name: string;
  type: string;
  status: string;
  description: string;
  priority: string;
  performer: string;
  performerId: number | null;
  author: string;
  project: string;
  projectId: number | null;
  statusId: number | null;
  typeId: number | null;
  prioritiesId: number | null;
  parentId: number | null;
  url: string;
  createdAt: string;
}

export const STATUS_MAP: Record<number, string> = {
  1: "New",
  2: "Develop",
  3: "Develop",
  4: "Code Review",
  5: "Code Review",
  6: "QA",
  7: "QA",
  8: "Done",
  9: "Canceled",
  10: "Closed",
  11: "Draft",
  12: "Backlog",
  13: "Discovery & Design",
  14: "Ready for QA",
  15: "Client's review",
};

export const PRIORITY_MAP: Record<number, string> = {
  1: "critical",
  2: "high",
  3: "medium",
  4: "low",
  5: "lowest",
};

export const TYPE_MAP: Record<number, string> = {
  1: "task",
  2: "bug",
  3: "add. feature",
  4: "regression bug",
};

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&mdash;/g, "—")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

export function buildTaskUrl(projectId: number, taskId: number): string {
  return `http://track.nordclan/projects/${projectId}/tasks/${taskId}`;
}

export function toTaskOutput(
  raw: RawTask,
  fallbackProjectId?: number,
): TaskOutput {
  const projectId =
    raw.projectId ?? raw.project?.id ?? fallbackProjectId ?? null;
  return {
    id: raw.id,
    name: raw.name,
    type: TYPE_MAP[raw.typeId ?? 0] ?? "unknown",
    status: STATUS_MAP[raw.statusId ?? 0] ?? "unknown",
    description: raw.description ? stripHtml(raw.description) : "",
    priority: PRIORITY_MAP[raw.prioritiesId ?? 0] ?? "unknown",
    performer: raw.performer?.fullNameRu ?? "",
    performerId: raw.performer?.id ?? raw.performerId ?? null,
    author: raw.author?.fullNameRu ?? "",
    project: raw.project?.name ?? "",
    projectId,
    statusId: raw.statusId ?? null,
    typeId: raw.typeId ?? null,
    prioritiesId: raw.prioritiesId ?? null,
    parentId: raw.parentId ?? null,
    url: projectId ? buildTaskUrl(projectId, raw.id) : "",
    createdAt: raw.createdAt ?? "",
  };
}

/**
 * Полный снимок задачи через GET /project/{projectId}/task/{taskId}.
 * Ответы POST/PUT трекера не содержат вложенных объектов performer/author/project,
 * поэтому после записи задача дочитывается. При ошибке чтения возвращается
 * снимок по данным ответа записи (fallbackRaw).
 */
export async function fetchFullTaskOutput(
  client: ApiClient,
  projectId: number,
  taskId: number,
  fallbackRaw?: RawTask,
): Promise<TaskOutput> {
  try {
    const result = await client.get(
      `/api/v1/project/${projectId}/task/${taskId}`,
    );
    const raw = (Array.isArray(result) ? result[0] : result) as RawTask;
    if (raw?.id) {
      return toTaskOutput(raw, projectId);
    }
  } catch {
    // падение чтения не должно терять результат записи
  }
  return toTaskOutput(
    fallbackRaw ?? ({ id: taskId, name: "", projectId } as RawTask),
    projectId,
  );
}
