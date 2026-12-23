export type HerdrAction = 'ADD' | 'KEEP' | 'UPDATE' | 'CONFLICT' | 'EXTERNAL';

export interface HerdrGitSource {
    url: string;
    path: string;
    commit: string;
    notices: string[];
}

export interface HerdrManifestItem {
    id: string;
    version: string;
    check?: boolean;
    git?: HerdrGitSource;
}

export interface HerdrManifest {
    version: string;
    testedAppVersion: string;
    items: HerdrManifestItem[];
}

export interface HerdrProposalItem {
    id: string;
    target: string;
    version: string;
    action: HerdrAction;
    source: string;
    installedVersion?: string;
}

export interface HerdrProposal {
    appHome: string;
    version: string;
    appInstalled: boolean;
    testedAppVersion: string;
    items: HerdrProposalItem[];
}

export type HerdrCommandRunner = (command: string, args: string[]) => Promise<string>;

export interface HerdrSyncOptions {
    force?: boolean;
    appHome?: string;
    homeDir?: string;
    run?: HerdrCommandRunner;
}

export interface HerdrSyncResult {
    written: string[];
    skipped: string[];
    warnings: string[];
    backupDir?: string;
}
