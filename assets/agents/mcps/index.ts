import type { McpManifest } from '../../types.js';

export const MCPS: McpManifest[] = [
    {
        id: 'github',
        version: '0.0.1',
        server: {
            command: 'npx',
            args: ['-y', '@modelcontextprotocol/server-github'],
            env: {
                GITHUB_PERSONAL_ACCESS_TOKEN: '',
            },
        },
    },
    {
        id: 'playwright-browser',
        version: '0.0.2',
        server: {
            command: 'npx',
            args: ['-y', '@playwright/mcp', '--isolated'],
        },
    },
    {
        id: 'postgres',
        version: '0.0.2',
        server: {
            command: 'npx',
            args: ['-y', '@bytebase/dbhub'],
            env: {
                DSN: '',
            },
        },
    },
];
