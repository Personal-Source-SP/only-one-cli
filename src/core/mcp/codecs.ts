import * as toml from '@iarna/toml';

import { isRecord } from '@/utils/index.js';

export type McpConfigCodec = {
    extension: string;
    stringify: (config: Record<string, unknown>) => string;
    parse: (content: string, path: string) => Record<string, unknown>;
};

const parseObject = (value: unknown, path: string, format: string): Record<string, unknown> => {
    if (!isRecord(value)) {
        throw new Error(`Malformed ${format} MCP configuration at '${path}': root must be an object`);
    }

    return value;
};

const jsonCodec: McpConfigCodec = {
    extension: 'json',
    stringify: (config) => `${JSON.stringify(config, null, 4)}\n`,
    parse: (content, path) => {
        try {
            return parseObject(JSON.parse(content), path, 'JSON');
        } catch (error) {
            if (error instanceof Error && error.message.startsWith('Malformed JSON')) throw error;

            throw new Error(`Malformed JSON MCP configuration at '${path}': ${error instanceof Error ? error.message : String(error)}`);
        }
    },
};

const tomlCodec: McpConfigCodec = {
    extension: 'toml',
    stringify: (config) => toml.stringify(config as toml.JsonMap),
    parse: (content, path) => {
        try {
            return parseObject(toml.parse(content), path, 'TOML');
        } catch (error) {
            if (error instanceof Error && error.message.startsWith('Malformed TOML')) throw error;

            throw new Error(`Malformed TOML MCP configuration at '${path}': ${error instanceof Error ? error.message : String(error)}`);
        }
    },
};

export { jsonCodec, tomlCodec };
