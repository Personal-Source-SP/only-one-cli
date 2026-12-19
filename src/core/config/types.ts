export interface BulkRepoConfig {
    name?: string;
    skip?: boolean;
    tags?: string[];
}

export interface BulkConfig {
    depth?: number;
    tags?: string[];
    exclude?: string[];
    concurrency?: number;
    repos?: Record<string, BulkRepoConfig>;
}

export type SearchScope = 'cross-project' | 'per-project';

export interface SearchConfig {
    top_k?: number;
    tags?: string[];
    scope?: SearchScope;
    structural?: boolean;
    interactive?: boolean;
    snippet_lines?: number;
}

export interface OnlyOneConfig {
    server?: string;
    project?: string;
    bulk?: BulkConfig;
    include?: string[];
    exclude?: string[];
    project_id?: string;
    project_name?: string;
    incremental?: boolean;
    organization?: string;
    search?: SearchConfig;
    agent_tools?: string[];
    index_mode?: IndexMode;
    git_access_token?: string;
}

export type IndexMode = 'local' | 'docker';

export type IndexModeSource = 'cli' | 'config' | 'default';

export interface ResolvedIndexMode {
    mode: IndexMode;
    source: IndexModeSource;
}

export interface GlobalOptions {
    json?: boolean;
    server?: string;
    project?: string;
}

export interface ResolvedGlobals {
    json: boolean;
    server: string;
    key?: string;
    project?: string;
}

export interface ResolvedBulkConfig {
    depth: number;
    tags: string[];
    exclude: string[];
    concurrency: number;
    repos: Record<string, BulkRepoConfig>;
}

export interface ResolvedSearchConfig {
    topK: number;
    tags: string[];
    scope: SearchScope;
    structural: boolean;
    interactive: boolean;
    snippetLines: number;
}

export interface SearchCliOptions {
    topK?: string;
    once?: boolean;
    scope?: string;
    tag?: string[];
    structural?: boolean;
    interactive?: boolean;
    snippetLines?: string;
    crossProject?: boolean;
}
