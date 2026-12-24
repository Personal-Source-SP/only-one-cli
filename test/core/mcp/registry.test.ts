import { MCPS } from '@assets/mcps/index.js';
import { describe, expect, it } from 'vitest';

import { readMcpManifests } from '@/core/mcp/registry.js';

describe('MCP Registry & Predefined Manifests', () => {
    it('registers playwright-browser with an isolated profile and no machine-specific path', async () => {
        const { manifests, warnings } = await readMcpManifests();
        expect(warnings).toHaveLength(0);

        const playwright = manifests.find((m) => m.id === 'playwright-browser');
        expect(playwright).toBeDefined();
        expect(playwright?.server.command).toBe('npx');
        expect(playwright?.server.args).toEqual(['-y', '@playwright/mcp', '--isolated']);
    });

    it('reads the postgres connection string from an env key that the server supports', async () => {
        const { manifests } = await readMcpManifests();
        const postgres = manifests.find((m) => m.id === 'postgres');

        expect(postgres?.server).toEqual({ command: 'npx', args: ['-y', '@bytebase/dbhub'], env: { DSN: '' } });
    });

    it('excludes servers whose npm package does not exist', async () => {
        const { manifests } = await readMcpManifests();

        expect(manifests.map((m) => m.id).sort()).toEqual(['github', 'playwright-browser', 'postgres']);
    });

    it('ensures playwright-browser has a valid decimal version in assets manifest', () => {
        const entry = MCPS.find((m) => m.id === 'playwright-browser');
        expect(entry).toBeDefined();
        expect(entry?.version).toBe('0.0.2');
    });

    it('ensures memory MCP is excluded from active manifests', async () => {
        const { manifests } = await readMcpManifests();
        const memoryMcp = manifests.find((m) => m.id === 'memory');
        expect(memoryMcp).toBeUndefined();
    });

    it('ensures clockify and zodinet-timesheet MCPs are excluded from active manifests', async () => {
        const { manifests } = await readMcpManifests();
        expect(manifests.find((m) => m.id === 'clockify')).toBeUndefined();
        expect(manifests.find((m) => m.id === 'zodinet-timesheet')).toBeUndefined();
    });
});
