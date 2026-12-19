export type InitCategory = 'package' | 'config' | 'mcp' | 'skill' | 'workflow' | 'rule' | 'gitignore';

export type ItemOrigin = 'selected' | 'auto-required';

export type ItemState = 'new' | 'existing' | 'action-only';

export interface PlannedItem {
    /** Unique immutable key for the planned item e.g. "skill:antigravity:grill-me" */
    key: string;
    name: string;
    state: ItemState;
    origin: ItemOrigin;
    category: InitCategory;
    target?: string;
    reason?: string;
    /** Human-readable reason if auto-required by dependency */
    destination?: string;
    /** Extra metadata specific to category */
    meta?: Record<string, any>;
}

export interface InitPlan {
    projectDir: string;
    items: PlannedItem[];
    selectedTools: string[];
}

export type ExecutionStatus = 'installed' | 'overwritten' | 'action-required' | 'skipped' | 'failed';

export interface ExecutedItemResult {
    item: PlannedItem;
    status: ExecutionStatus;
    error?: string;
    details?: string;
}

export interface InitResult {
    plan: InitPlan;
    results: ExecutedItemResult[];
    summary: {
        failedCount: number;
        skippedCount: number;
        installedCount: number;
        overwrittenCount: number;
        actionRequiredCount: number;
    };
}
