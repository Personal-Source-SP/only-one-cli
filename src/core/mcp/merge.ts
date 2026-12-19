import type { McpManifest, McpMergeResult, McpMergeStatus } from './types.js';

export type MergeMcpServersResponse = {
    changed: boolean;
    results: McpMergeResult[];
    servers: Record<string, unknown>;
};

export const getMcpCredentialKeys = (manifest: McpManifest): string[] =>
    Object.entries(manifest.server.env ?? {})
        .filter(([, value]) => value === '')
        .map(([key]) => key);

export const mergeMcpServers = (
    existingServers: Record<string, unknown>,
    manifests: McpManifest[],
    ideId?: string,
    overwriteList?: string[],
): MergeMcpServersResponse => {
    const servers: Record<string, unknown> = { ...existingServers };
    const results: McpMergeResult[] = [];
    let changed = false;

    for (const manifest of manifests) {
        const hasExisting = Object.prototype.hasOwnProperty.call(servers, manifest.id);
        if (hasExisting) {
            const isConfirmed = ideId && overwriteList && overwriteList.includes(`${ideId}:${manifest.id}`);
            if (!isConfirmed) {
                results.push({ id: manifest.id, status: 'skipped', credentialKeys: getMcpCredentialKeys(manifest) });
                continue;
            }
        }

        servers[manifest.id] = manifest.server;
        changed = true;
        const status: McpMergeStatus = hasExisting ? ('overwritten' as any) : 'added';
        results.push({ status, id: manifest.id, credentialKeys: getMcpCredentialKeys(manifest) });
    }

    if (!changed) {
        return { results, changed: false, servers: existingServers };
    }

    return { changed, results, servers };
};
