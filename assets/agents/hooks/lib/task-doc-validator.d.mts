export interface TaskDocValidationResult {
    valid: boolean;
    errors: string[];
    warnings?: string[];
    taskCount?: number;
    totalFindings?: number;
    statusCounts?: Record<string, number>;
}

export interface TaskDocPathCheckResult extends TaskDocValidationResult {
    checked: boolean;
    kind?: 'concept' | 'plan' | 'debug' | 'review';
}

export function parseSimpleFrontmatter(raw: string): Record<string, string | number | boolean | string[] | null>;
export function validateMermaidBlocks(content: string): { valid: boolean; errors: string[] };
export function validateConceptDoc(content: string): TaskDocValidationResult;
export function validatePlanDoc(content: string): TaskDocValidationResult;
export function validateDebugDoc(content: string): TaskDocValidationResult;
export function validateReviewDoc(content: string): TaskDocValidationResult;
export function validateTaskDocByPath(
    filePath: string,
    content: string,
    options?: { isPartialEdit?: boolean },
): TaskDocPathCheckResult;
