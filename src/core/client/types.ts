export interface CreateProjectResponse {
    id: string;
}

export interface BackendProject {
    id: string;
    name?: string;
    status?: string;
    project?: string;
    existed?: boolean;
    organization?: string;
}

export interface CreateProjectInput {
    name: string;
    sourceType: 'git' | 'prebuilt' | 'zip';
    tags?: string[];
    project?: string;
    organization?: string;
    sourceUri?: string | null;
    defaultBranch?: string | null;
}

export type Fetcher = typeof fetch;

export type SearchScope = 'cross-project' | 'per-project';

export interface SearchResult {
    score: number;
    content: string;
    endLine: number;
    filePath: string;
    language: string;
    projectId: string;
    startLine: number;
    projectName: string;
}

export interface SearchStructuralProcess {
    id?: string;
    name?: string;
    summary?: string;
}

export interface SearchStructural {
    processes?: SearchStructuralProcess[];
    error?: { code: string; message: string };
}

export interface SearchResponse {
    total: number;
    results: SearchResult[];
    structural?: SearchStructural;
}

export interface ImpactSummary {
    direct?: number;
    modules_affected?: number;
    processes_affected?: number;
}

export interface ImpactResponse {
    risk?: string;
    impactedCount?: number;
    summary?: ImpactSummary;
    error?: { code: string; message: string };
    target?: { name?: string; filePath?: string };
}

export interface CallGraphResponse {
    edges?: unknown[];
    nodes?: unknown[];
    root?: { name?: string };
    error?: { code: string; message: string };
}

export interface SearchOptions {
    topK?: number;
    tags?: string[];
    projectId?: string;
    scope?: SearchScope;
    includeStructural?: boolean;
}

export interface ImpactOptions {
    depth?: number;
    projectId?: string;
}

export interface CallGraphOptions {
    projectId?: string;
    direction?: 'callers' | 'callees' | 'both';
}

export interface ListJobsOptions {
    projectId?: string;
}

export interface TriggerJobInput {
    projectId: string;
    incremental: boolean;
}

export interface RemoteIndexInput {
    name: string;
    repoUrl: string;
    pat?: string;
    branch?: string;
    tags?: string[];
}

export interface UploadZipInput {
    name: string;
    zipPath: string;
    tags?: string[];
}

export interface UploadPrebuiltIndexInput {
    name: string;
    bundlePath: string;
    tags?: string[];
    fileCount?: number;
    projectId?: string;
    projectSlug?: string;
    organization?: string;
}

export interface UploadPrebuiltIndexResponse {
    id: string;
    name?: string;
    status?: string;
    project?: string;
    existed?: boolean;
    projectId?: string;
    organization?: string;
    indexVersionId?: string;
}

export interface IndexVersionMetadata {
    tags?: string[];
    commitSha?: string;
    createdAt?: string;
    createdBy?: string;
    fileCount?: number;
    isLatest?: boolean;
    projectId?: string;
    projectName?: string;
    indexVersionId?: string;
    artifactChecksum?: string;
}

export interface ListIndexesOptions {
    tag?: string;
    limit?: number;
    projectId?: string;
}

export interface LatestIndexMetadata {
    commitSha?: string;
    createdAt?: string;
    indexVersionId?: string;
    artifactChecksum?: string;
}

export interface FileContentResponse {
    content: string;
    filePath: string;
    projectId: string;
}

export interface ProjectStructureInfo {
    projectId: string;
    structuralFilename: string;
    structuralFileSize: number;
    name?: string;
    project?: string;
    organization?: string;
}

export interface SourceFileListResponse {
    files: string[];
    indexedAt: string;
    projectId: string;
}

export interface SourceFileContentResponse {
    content: string;
    filePath: string;
    projectId: string;
}
