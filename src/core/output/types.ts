export interface IndexVersionRow {
    tags: string[];
    commitSha: string;
    createdAt: string;
    createdBy: string;
    isLatest: boolean;
    projectId: string;
    projectName: string;
    indexVersionId: string;
}

export interface BulkDryRunEntry {
    name: string;
    path: string;
    skip: boolean;
    tags: string[];
    excluded?: boolean;
}

export interface BulkSummaryStats {
    failed: number;
    indexed: number;
    skipped: number;
    excluded: number;
}
