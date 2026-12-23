import { describe, expect, it } from 'vitest';

import { mergeMcpServers } from '@/core/mcp/merge.js';
import type { McpManifest } from '@/core/mcp/types.js';

const manifest = {
    id: 'github',
    server: { command: 'npx', args: ['new'], env: { TOKEN: '', MODE: 'default' } },
} as unknown as McpManifest;

const overwrite = (env?: Record<string, string>) =>
    mergeMcpServers({ github: { command: 'npx', args: ['old'], env } }, [manifest], 'antigravity', ['antigravity:github']).servers.github;

describe('mergeMcpServers overwrite', () => {
    it('keeps user credentials while refreshing the rest of the server config', () => {
        expect(overwrite({ TOKEN: 'user-secret', MODE: 'custom' })).toEqual({
            command: 'npx',
            args: ['new'],
            env: { MODE: 'default', TOKEN: 'user-secret' },
        });
    });

    it('uses the empty placeholder when no credential exists', () => {
        expect(overwrite()).toEqual(manifest.server);
    });
});
