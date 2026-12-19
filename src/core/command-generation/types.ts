export type CommandContent = {
    id: string;
    body: string;
    name: string;
    tags: string[];
    category: string;
    description: string;
};

export type GeneratedCommand = {
    path: string;
    content: string;
};

export type ToolCommandAdapter = {
    toolId: string;
    getFilePath: (commandId: string) => string;
    getInvokeLabel: (commandId: string) => string;
    formatFile: (content: CommandContent) => string;
};

export type SkillContent = {
    body: string;
    name: string;
    description: string;
};

export type GeneratedSkill = {
    path: string;
    content: string;
};
