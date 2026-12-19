import type { SubagentManifest } from '@assets/types.js';
import yaml from 'js-yaml';

const TOOL_MAP_BY_IDE: Record<string, Record<string, string[]>> = {
    claude: {
        read_file: ['Read'],
        edit_file: ['Edit'],
        run_command: ['Bash'],
        write_file: ['Write'],
        browser_type: ['browser_type'],
        browser_click: ['browser_click'],
        browser_navigate: ['browser_navigate'],
        browser_fill_form: ['browser_fill_form'],
        browser_take_screenshot: ['browser_take_screenshot'],
        browser_console_messages: ['browser_console_messages'],
        browser_network_requests: ['browser_network_requests'],
    },
    cursor: {
        read_file: ['read_file'],
        edit_file: ['edit_file'],
        write_file: ['write_file'],
        run_command: ['run_command'],
        browser_type: ['browser_type'],
        browser_click: ['browser_click'],
        browser_navigate: ['browser_navigate'],
        browser_fill_form: ['browser_fill_form'],
        browser_take_screenshot: ['browser_take_screenshot'],
        browser_console_messages: ['browser_console_messages'],
        browser_network_requests: ['browser_network_requests'],
    },
    antigravity: {
        read_file: ['read_file'],
        edit_file: ['edit_file'],
        write_file: ['write_file'],
        run_command: ['run_command'],
        browser_type: ['browser_type'],
        browser_click: ['browser_click'],
        browser_navigate: ['browser_navigate'],
        browser_fill_form: ['browser_fill_form'],
        browser_take_screenshot: ['browser_take_screenshot'],
        browser_console_messages: ['browser_console_messages'],
        browser_network_requests: ['browser_network_requests'],
    },
};

export function mapSubagentToolsForIde(tools: string[], ideId: string): string[] {
    const table = TOOL_MAP_BY_IDE[ideId];
    if (!table) return [...tools];

    const mapped: string[] = [];

    for (const tool of tools) {
        const resolved = table[tool];
        if (!resolved) continue;

        for (const item of resolved) {
            if (!mapped.includes(item)) mapped.push(item);
        }
    }

    return mapped;
}

export function renderSubagentForIde(rawMarkdown: string, ideId: string): string {
    const match = rawMarkdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!match) return rawMarkdown;

    const parsed = yaml.load(match[1]);
    const frontmatter = (parsed && typeof parsed === 'object' ? parsed : {}) as unknown as Record<string, unknown>;
    const body = match[2];

    if (Array.isArray(frontmatter.tools)) {
        frontmatter.tools = mapSubagentToolsForIde(
            frontmatter.tools.map((t) => String(t)),
            ideId,
        );
    }

    if (Array.isArray(frontmatter.disallowedTools)) {
        frontmatter.disallowedTools = mapSubagentToolsForIde(
            frontmatter.disallowedTools.map((t) => String(t)),
            ideId,
        );
    }

    const serialized = yaml.dump(frontmatter, { noRefs: true, lineWidth: -1 }).trimEnd();
    return `---\n${serialized}\n---\n${body}`;
}

export interface SubagentCompatibilityReport {
    valid: boolean;
    errors: string[];
}

export function validateSubagentToolCompatibility(manifests: SubagentManifest[]): SubagentCompatibilityReport {
    const errors: string[] = [];

    for (const manifest of manifests) {
        for (const target of manifest.supportedTargets) {
            const table = TOOL_MAP_BY_IDE[target];
            if (!table) continue;

            for (const tool of manifest.tools || []) {
                if (!Object.hasOwn(table, tool)) {
                    errors.push(`Subagent '${manifest.id}' declares unsupported tool '${tool}' for target '${target}'`);
                }
            }

            for (const disallowed of manifest.disallowedTools || []) {
                if (!Object.hasOwn(table, disallowed)) {
                    errors.push(`Subagent '${manifest.id}' declares unsupported disallowedTool '${disallowed}' for target '${target}'`);
                }
            }
        }
    }

    return { errors, valid: errors.length === 0 };
}
