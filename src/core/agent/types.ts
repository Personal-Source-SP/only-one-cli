export type AgentArtifactSummary = {
    toolId: string;
    skillPath: string;
    invokeLabel: string;
    skillInstalled: boolean;
    commandInstalled: boolean;
    skillOverwritten: boolean;
    commandPath: string | null;
    commandOverwritten: boolean;
    commandSkipped?: boolean;
};
