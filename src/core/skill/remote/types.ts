export type SkillSyncState = 'up-to-date' | 'update-available' | 'local-modified' | 'not-installed' | 'offline';

export interface RemoteSkillMeta {
    name: string;
    source: string;
    computedHash: string;
    sourceType: 'github' | 'skills.sh';
    branch?: string;
    skillPath?: string;
    updatedAt?: string;
    description?: string;
    installedAt?: string;
}

export interface SkillsLockfile {
    version: number;
    skills: Record<string, RemoteSkillMeta>;
}

export interface SkillStatusReport {
    source: string;
    skillName: string;
    currentHash: string;
    state: SkillSyncState;
    remoteHash?: string;
    lastUpdated?: string;
    installedPath?: string;
}
