import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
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
): Promise<TeamMemberOutput[]> {
  const response = (await client.get(
    "/api/v1/user/roles?status=true&departments=36",
  )) as TeamMember[] | { items?: TeamMember[]; data?: TeamMember[] };

  const members: TeamMember[] = Array.isArray(response)
    ? response
    : response?.items ?? response?.data ?? [];

  const active = members.filter((m) => m.active === 1);

  return active.map((m) => ({
    id: m.id,
    login: m.login,
    fullNameRu:
      m.fullNameRu ??
      [m.firstNameRu, m.lastNameRu].filter(Boolean).join(" "),
    firstNameRu: m.firstNameRu,
    lastNameRu: m.lastNameRu,
    middleNameRu: m.middleNameRu,
  }));
}

export function registerTeamMembersResource(
  server: McpServer,
  client: ApiClient,
): void {
  registerResourceWithTool(server, client, {
    name: "team-members",
    uri: "tracker://team/members",
    fetcher: fetchTeamMembers,
  });
}
