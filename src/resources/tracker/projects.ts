import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ApiClient } from "../../client/api-client.js";
import { registerResourceWithTool } from "../resource-tool-factory.js";

interface Project {
  id: number;
  name: string;
}

interface ProjectOutput {
  id: number;
  name: string;
}

export async function fetchProjects(
  client: ApiClient,
  args: Record<string, unknown> = {},
): Promise<ProjectOutput[]> {
  const response = (await client.get("/api/v1/project-all")) as
    | Project[]
    | { data?: Project[] };

  const projects: Project[] = Array.isArray(response)
    ? response
    : response?.data ?? [];

  const query =
    typeof args.query === "string" ? args.query.trim().toLowerCase() : "";

  return projects
    .filter((p) => !query || (p.name ?? "").toLowerCase().includes(query))
    .map((p) => ({
      id: p.id,
      name: p.name,
    }));
}

export function registerProjectsResource(
  server: McpServer,
  client: ApiClient,
): void {
  registerResourceWithTool(server, client, {
    name: "projects",
    uri: "tracker://projects",
    toolDescription:
      "Получить список проектов трекера. Опционально — фильтр по подстроке названия",
    toolSchema: {
      query: z
        .string()
        .optional()
        .describe("Подстрока названия проекта (без учета регистра)"),
    },
    fetcher: fetchProjects,
  });
}
