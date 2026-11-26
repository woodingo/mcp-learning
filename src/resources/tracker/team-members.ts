import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ApiClient } from "../../client/api-client.js";
import { registerResourceWithTool } from "../resource-tool-factory.js";

interface TeamMember {
  id: number;
  login?: string;
  firstNameRu?: string;
  lastNameRu?: string;
  middleNameRu?: string;
  fullNameRu?: string;
  active: number;
}

interface TeamMemberOutput {
  id: number;
  login?: string;
  fullNameRu: string;
  firstNameRu?: string;
  lastNameRu?: string;
  middleNameRu?: string;
}

export async function fetchTeamMembers(
  client: ApiClient,
  args: Record<string, unknown> = {},
): Promise<TeamMemberOutput[]> {
  const response = (await client.get(
    "/api/v1/user/roles?status=true&departments=36",
  )) as TeamMember[] | { items?: TeamMember[]; data?: TeamMember[] };

  const members: TeamMember[] = Array.isArray(response)
    ? response
    : response?.items ?? response?.data ?? [];

  const active = members.filter((m) => m.active === 1);

  const query =
    typeof args.query === "string" ? args.query.trim().toLowerCase() : "";

  return active
    .map((m) => ({
      id: m.id,
      login: m.login,
      fullNameRu:
        m.fullNameRu ??
        [m.firstNameRu, m.lastNameRu].filter(Boolean).join(" "),
      firstNameRu: m.firstNameRu,
      lastNameRu: m.lastNameRu,
      middleNameRu: m.middleNameRu,
    }))
    .filter(
      (m) =>
        !query ||
        (m.fullNameRu ?? "").toLowerCase().includes(query) ||
        (m.login ?? "").toLowerCase().includes(query),
    );
}

export function registerTeamMembersResource(
  server: McpServer,
  client: ApiClient,
): void {
  registerResourceWithTool(server, client, {
    name: "team-members",
    uri: "tracker://team/members",
    toolDescription:
      "Получить активных участников команды. Опционально — фильтр по ФИО или логину",
    toolSchema: {
      query: z
        .string()
        .optional()
        .describe("Подстрока ФИО или логина (без учета регистра)"),
    },
    fetcher: fetchTeamMembers,
  });
}
