import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ApiClient } from "../../client/api-client.js";
import {
  fetchFullTaskOutput,
  toTaskOutput,
  type RawTask,
} from "../../resources/tracker/task-dto.js";

const INVERSE_STATUS_MAP: Record<string, number> = {
  New: 1,
  Develop: 2,
  "Code Review": 4,
  QA: 6,
  Done: 8,
  Closed: 10,
  Canceled: 9,
};

export function registerTransferTaskTool(
  server: McpServer,
  client: ApiClient,
): void {
  server.tool(
    "tracker_transfer_task",
    "Перевести задачу в новый статус и/или назначить исполнителя",
    {
      projectId: z.number().describe("ID проекта"),
      taskId: z.number().describe("ID задачи"),
      performerId: z
        .number()
        .optional()
        .describe(
          "ID нового исполнителя (0 = убрать исполнителя). Не указывайте — чтобы оставить текущего исполнителя без изменений",
        ),
      status: z
        .enum([
          "New",
          "Develop",
          "Code Review",
          "QA",
          "Done",
          "Closed",
          "Canceled",
        ])
        .describe("Новый статус задачи"),
    },
    async ({ projectId, taskId, performerId, status }) => {
      const statusId = INVERSE_STATUS_MAP[status];

      const body: Record<string, unknown> = { id: taskId, statusId };
      if (performerId !== undefined) {
        body.performerId = performerId;
      } else {
        // Пропущенный performerId трекер трактует как сброс исполнителя,
        // поэтому, чтобы просто сменить статус, подставляем текущего.
        const current = (await client.get(
          `/api/v1/project/${projectId}/task/${taskId}`,
        )) as RawTask;
        const rawCurrent = (
          Array.isArray(current) ? current[0] : current
        ) as RawTask;
        body.performerId = rawCurrent?.performer?.id ?? rawCurrent?.performerId ?? 0;
      }

      const result = await client.put(
        `/api/v1/project/${projectId}/task/${taskId}`,
        body,
      );

      const raw = (Array.isArray(result) ? result[0] : result) as RawTask;
      // Ответ PUT не содержит вложенных performer/author/project —
      // дочитываем задачу, чтобы вернуть полный снимок с именами.
      const output = raw?.id
        ? await fetchFullTaskOutput(client, projectId, raw.id, raw)
        : toTaskOutput(raw, projectId);

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(output, null, 2),
          },
        ],
      };
    },
  );
}
