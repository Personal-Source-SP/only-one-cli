export type AssetType = 'skills' | 'rules' | 'mcps' | 'packages' | 'configs' | 'combos' | 'git' | 'vs' | 'subagents' | 'linter';

export interface RemoteSkillLockMeta {
    source: string;
    sourceType: 'github' | 'skills.sh';
    branch?: string;
    skillPath?: string;
    computedHash: string;
    updatedAt?: string;
}

export interface InstalledAssetRecord {
    version: string;
    installedAt: string;
    updatedAt?: string;
    files?: string[];
    remote?: RemoteSkillLockMeta;
}

export interface OnlyOneInstalledState {
    schemaVersion: 1;
    updatedAt: string;
    installed: Partial<Record<AssetType, Record<string, InstalledAssetRecord>>>;
}

export type AssetUpdateStatus = 'up-to-date' | 'outdated' | 'missing' | 'removed' | 'untracked';

export interface AssetInspectionItem {
    type: AssetType;
    id: string;
    name: string;
    installedVersion?: string;
    latestVersion: string;
    status: AssetUpdateStatus;
}
