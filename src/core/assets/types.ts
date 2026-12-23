export type AssetType = 'skills' | 'rules' | 'mcps' | 'packages' | 'configs' | 'combos' | 'git' | 'vs' | 'subagents' | 'linter' | 'herdr';

export interface RemoteSkillLockMeta {
    source: string;
    computedHash: string;
    sourceType: 'github' | 'skills.sh';
    branch?: string;
    skillPath?: string;
    updatedAt?: string;
}

export interface InstalledAssetRecord {
    version: string;
    installedAt: string;
    files?: string[];
    updatedAt?: string;
    remote?: RemoteSkillLockMeta;
}

export interface OnlyOneInstalledState {
    schemaVersion: 1;
    updatedAt: string;
    installed: Partial<Record<AssetType, Record<string, InstalledAssetRecord>>>;
}

export type AssetUpdateStatus = 'up-to-date' | 'outdated' | 'missing' | 'removed' | 'untracked';

export interface AssetInspectionItem {
    id: string;
    name: string;
    type: AssetType;
    latestVersion: string;
    status: AssetUpdateStatus;
    installedVersion?: string;
}
