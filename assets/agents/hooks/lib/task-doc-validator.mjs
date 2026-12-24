const SUPPORTED_MERMAID_TYPES = /^(flowchart|graph|sequenceDiagram|stateDiagram(?:-v2)?|classDiagram|erDiagram|xychart-beta)\b/;
const FLOWCHART_KEYWORDS = 'style|linkStyle|classDef|class|end|graph|flowchart|subgraph|interpolate';
const SEQUENCE_KEYWORDS =
    'box|loop|alt|opt|par|par_over|end|note|rect|activate|deactivate|participant|actor|else|and|critical|break|option|over|links?|title|autonumber|destroy|create|properties|details';
// Mermaid fails to parse these keywords as IDs. Flowchart keywords are case-sensitive; sequence keywords are not.
const RESERVED_FLOWCHART_IDS = [
    new RegExp(`(?<![\\w-])(${FLOWCHART_KEYWORDS})(?:-[\\w-]+)?[[({]`),
    new RegExp(`(?:[-=.]>|---|&)\\s*(${FLOWCHART_KEYWORDS}|click|href|call)(?![\\w[({])`),
    new RegExp(`^(${FLOWCHART_KEYWORDS}|href|call)\\s*(?:--|==|-\\.|&)`),
];
const RESERVED_SEQUENCE_IDS = [
    new RegExp(`^(${SEQUENCE_KEYWORDS})\\s*<{0,2}-`, 'i'),
    new RegExp(`-(?:>{1,2}|x|\\))\\s*[+-]?\\s*(${SEQUENCE_KEYWORDS})\\s*$`, 'i'),
];
const TASK_DOC_PATH_REGEX = /(?:^|\/)only-one\/tasks\/[^/]+\/(concept|plan|debug|review)\.md$/i;
const TEST_FILE_REGEX = /(\.test\.|\.spec\.|_test\.)/i;
const TASK_BLOCK_REGEX = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;

export function parseSimpleFrontmatter(raw) {
    const data = {};
    for (const line of String(raw || '').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const match = trimmed.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
        if (!match) continue;
        const key = match[1];
        let value = match[2].trim();
        if (value === '~' || value === 'null' || value === '') {
            data[key] = null;
        } else if (value === 'true') {
            data[key] = true;
        } else if (value === 'false') {
            data[key] = false;
        } else if (value.startsWith('[') && value.endsWith(']')) {
            const inner = value.slice(1, -1).trim();
            data[key] = inner ? inner.split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')) : [];
        } else {
            data[key] = value.replace(/^['"]|['"]$/g, '');
        }
    }
    return data;
}

function extractFrontmatter(content, label, requiredKeys, errors) {
    const fmMatch = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
    if (!fmMatch) {
        errors.push(`Missing YAML frontmatter in ${label}`);
        return null;
    }
    const fm = parseSimpleFrontmatter(fmMatch[1]);
    for (const key of requiredKeys) {
        if (fm[key] === undefined || fm[key] === null || fm[key] === '') {
            errors.push(`Frontmatter missing ${key}`);
        }
    }
    return fm;
}

function findReservedId(diagramType, text) {
    if (/^(?:flowchart|graph)\b/.test(diagramType)) {
        const syntax = text.replace(/"[^"]*"/g, '""').replace(/\|[^|]*\|/g, ' ');
        return RESERVED_FLOWCHART_IDS.map((regex) => syntax.match(regex)?.[1]).find(Boolean);
    }
    if (diagramType.startsWith('sequenceDiagram')) {
        const syntax = text.split(':')[0];
        return RESERVED_SEQUENCE_IDS.map((regex) => syntax.match(regex)?.[1]).find(Boolean);
    }
    return undefined;
}

export function validateMermaidBlocks(content) {
    const errors = [];
    const lines = String(content || '').split(/\r?\n/);
    let inBlock = false;
    let blockNum = 0;
    let startLine = 0;
    let blockLines = [];

    const inspectBlock = (num, lineOffset, bodyLines) => {
        const meaningful = bodyLines
            .map((text, idx) => ({ text: text.trim(), raw: text, line: lineOffset + idx + 1 }))
            .filter((item) => item.text && !item.text.startsWith('%%'));
        if (meaningful.length === 0) {
            errors.push(`Mermaid block #${num} (line ${lineOffset}): Empty diagram block`);
            return;
        }
        if (!SUPPORTED_MERMAID_TYPES.test(meaningful[0].text)) {
            errors.push(`Mermaid block #${num} (line ${meaningful[0].line}): Unsupported diagram type "${meaningful[0].text}"`);
        }
        for (const item of meaningful.slice(1)) {
            const { text, line } = item;
            const reservedId = findReservedId(meaningful[0].text, text);
            if (reservedId) {
                errors.push(
                    `Mermaid block #${num} (line ${line}): Reserved keyword "${reservedId}" used as an ID; rename it, e.g. "${reservedId}Node"`,
                );
            }
            const unescapedQuotes = text.replace(/\\"/g, '').match(/"/g);
            if (unescapedQuotes && unescapedQuotes.length % 2 !== 0) {
                errors.push(`Mermaid block #${num} (line ${line}): Unclosed double quote`);
            }
            if (/\[\//.test(text) || /\[\\/.test(text)) {
                errors.push(`Mermaid block #${num} (line ${line}): Avoid trapezoid token "[/" or "[\\" inside node syntax`);
            }
            for (const qm of text.matchAll(/"([^"]*)"/g)) {
                const label = qm[1];
                if (label.includes('&')) {
                    errors.push(`Mermaid block #${num} (line ${line}): Raw "&" inside label; use "and" or "và"`);
                }
                if (/[<>]/.test(label)) {
                    errors.push(`Mermaid block #${num} (line ${line}): Raw "<" or ">" inside label causes HTML conflict`);
                }
                if (/\[[^\]]*\]/.test(label)) {
                    errors.push(`Mermaid block #${num} (line ${line}): Nested unescaped "[...]" inside label`);
                }
            }
            for (const nodeMatch of text.matchAll(/\b[A-Za-z0-9_]+\[([^\]"]+)\]/g)) {
                const rawLabel = nodeMatch[1];
                if (/[()&/:]/.test(rawLabel)) {
                    errors.push(
                        `Mermaid block #${num} (line ${line}): Unquoted node label with special chars "${rawLabel}" — wrap in double quotes`,
                    );
                }
            }
            const subgraphMatch = text.match(/^subgraph\s+(.+)$/);
            if (subgraphMatch && /\s/.test(subgraphMatch[1]) && !/^[A-Za-z0-9_]+\s+\["[^"]+"\]$/.test(subgraphMatch[1])) {
                errors.push(`Mermaid block #${num} (line ${line}): Invalid subgraph syntax — use \`subgraph Id ["Title"]\``);
            }
        }
    };

    for (let i = 0; i < lines.length; i += 1) {
        const trimmed = lines[i].trim();
        if (!inBlock && /^```mermaid\s*$/i.test(trimmed)) {
            inBlock = true;
            blockNum += 1;
            startLine = i + 1;
            blockLines = [];
            continue;
        }
        if (inBlock && /^```\s*$/.test(trimmed)) {
            inBlock = false;
            inspectBlock(blockNum, startLine, blockLines);
            continue;
        }
        if (inBlock) blockLines.push(lines[i]);
    }
    if (inBlock) {
        errors.push(`Mermaid block #${blockNum} (line ${startLine}): Unclosed \`\`\`mermaid code fence`);
    }
    return { valid: errors.length === 0, errors };
}

export function validateConceptDoc(content) {
    const errors = [];
    const warnings = [];
    extractFrontmatter(content, 'concept.md', ['slug', 'status'], errors);

    const requiredHeadings = [
        { regex: /^## 1\.\s*Problem\b/im, label: '## 1. Problem & Goal' },
        { regex: /^## 2\.\s*Scope Boundaries\b/im, label: '## 2. Scope Boundaries' },
        { regex: /^## 3\.\s*Proposed Solution\b/im, label: '## 3. Proposed Solution & Core Mechanism' },
        { regex: /^## 4\.\s*Critical Risks\b/im, label: '## 4. Critical Risks & Edge Cases' },
    ];
    for (const h of requiredHeadings) {
        if (!h.regex.test(content)) errors.push(`Missing required section: ${h.label}`);
    }
    if (!/```mermaid/i.test(content)) {
        warnings.push('concept.md has no Mermaid diagram in Section 3');
    }
    const mermaidRes = validateMermaidBlocks(content);
    errors.push(...mermaidRes.errors);

    return { valid: errors.length === 0, errors, warnings };
}

function validateTaskBlocks(sFileContent, errors, warnings, requireTaskType) {
    const taskMatches = [...sFileContent.matchAll(TASK_BLOCK_REGEX)];
    if (taskMatches.length === 0) {
        errors.push('File Changes section contains zero machine-readable file task blocks');
        return 0;
    }

    const readWave = (block) => Number(block.match(/-\s*\*\*Wave\*\*:\s*`?(\d+)/i)?.[1] ?? 1);
    const waveByOrder = new Map(
        taskMatches.map((match, idx) => [
            Number(match[0].match(/\d+/)[0]),
            readWave(sFileContent.slice(match.index, taskMatches[idx + 1]?.index)),
        ]),
    );
    const waveByFile = new Map();
    taskMatches.forEach((match, idx) => {
        const filePath = match[2].trim();
        const startIdx = match.index;
        const endIdx = idx + 1 < taskMatches.length ? taskMatches[idx + 1].index : sFileContent.length;
        const singleBlock = sFileContent.slice(startIdx, endIdx);

        if (!/-\s*\*\*Status\*\*:/i.test(singleBlock)) warnings.push(`Task ${idx + 1} (${filePath}): Missing Status`);
        if (!/-\s*\*\*Depends On\*\*:/i.test(singleBlock)) warnings.push(`Task ${idx + 1} (${filePath}): Missing Depends On`);

        const waveMatch = singleBlock.match(/-\s*\*\*Wave\*\*:\s*`?(\d+)/i);
        const waveNum = waveMatch ? parseInt(waveMatch[1], 10) : 1;
        if (!waveMatch) {
            warnings.push(`Task ${idx + 1} (${filePath}): Missing Wave metadata (defaulting to Wave 1 sequential)`);
        } else if (waveNum <= 0) {
            errors.push(`Task ${idx + 1} (${filePath}): Invalid Wave number (must be >= 1)`);
        }

        const taskTypeMatch = singleBlock.match(/-\s*\*\*Task Type\*\*:\s*`?(code|non-code)`?/i);
        if (!taskTypeMatch) {
            if (requireTaskType) {
                errors.push(`Task ${idx + 1} (${filePath}): Missing or invalid Task Type (must be 'code' or 'non-code')`);
            } else {
                warnings.push(`Task ${idx + 1} (${filePath}): Missing Task Type`);
            }
        } else if (taskTypeMatch[1].toLowerCase() === 'non-code' && TEST_FILE_REGEX.test(filePath)) {
            errors.push(`Task ${idx + 1} (${filePath}): Non-code tasks must not target test files`);
        }

        if (!/```diff[\s\S]*?```/i.test(singleBlock)) {
            errors.push(`Task ${idx + 1} (${filePath}): Missing Git Unified Diff block`);
        }

        const fileKey = filePath.replace(/\\/g, '/').replace(/^\.\//, '');
        const firstWave = waveByFile.get(fileKey);
        if (firstWave === undefined) {
            waveByFile.set(fileKey, waveNum);
        } else if (firstWave === waveNum) {
            errors.push(`Task ${idx + 1} (${filePath}): Multiple tasks in Wave ${waveNum} target the same file`);
        } else {
            errors.push(
                `Task ${idx + 1} (${filePath}): Wave ${firstWave} and Wave ${waveNum} target the same file; merge them into one task block`,
            );
        }

        const dependsOn = singleBlock.match(/-\s*\*\*Depends On\*\*:\s*([^\r\n]+)/i)?.[1] ?? '';
        for (const [, order] of dependsOn.matchAll(/###\s*(\d+)/g)) {
            const dependencyWave = waveByOrder.get(Number(order));
            if (dependencyWave > waveNum) {
                errors.push(
                    `Task ${idx + 1} (${filePath}): Wave dependency inversion - Wave ${waveNum} depends on task ${order} in Wave ${dependencyWave}`,
                );
            }
        }

        if (TEST_FILE_REGEX.test(filePath)) {
            const basePath = filePath.replace(/\.(test|spec)\./, '.').replace(/_test\./, '.');
            const codeTaskIdx = taskMatches.findIndex((m) => m[2].trim() === basePath);
            if (codeTaskIdx !== -1 && codeTaskIdx < idx) {
                errors.push(
                    `Task ${idx + 1} (${filePath}): Pragmatic TDD violation - test task must appear before code task '${basePath}'`,
                );
            }
        }
    });
    return taskMatches.length;
}

function validateDirectoryTree(content, sFileContent, errors) {
    const tree = content.match(/^##+ .*Directory Structure[^\r\n]*\s*```[a-z]*\r?\n([\s\S]*?)```/im)?.[1] ?? '';
    const taggedLines = tree
        .split(/\r?\n/)
        .map((line) => line.split(/\s#/)[0].trim())
        .filter((line) => /\[(?:NEW|MODIFY|DELETE|RENAME)\]/.test(line));
    if (taggedLines.length === 0) return;

    for (const line of taggedLines) {
        const tagCount = line.match(/\[(?:NEW|MODIFY|DELETE|RENAME)\]/g).length;
        if (tagCount > 1 || /[,{}]/.test(line)) {
            errors.push(`Directory tree: Put each file on its own line - "${line}"`);
        } else if (/\/\[(?:NEW|MODIFY|DELETE|RENAME)\]/.test(line)) {
            errors.push(`Directory tree: Do not put the tag inside a path - "${line}"`);
        }
    }

    for (const [, , filePath] of sFileContent.matchAll(TASK_BLOCK_REGEX)) {
        const fileName = filePath.trim().split('/').pop();
        if (!taggedLines.some((line) => line.includes(fileName))) {
            errors.push(`Directory tree: Missing file "${filePath.trim()}"`);
        }
    }
}

export function validatePlanDoc(content) {
    const errors = [];
    const warnings = [];
    extractFrontmatter(content, 'plan.md', ['slug', 'status'], errors);

    const s1Index = content.search(/## Section 1\.\s*Directory Structure/i);
    const sStoryIndex = content.search(/## Section (?:1\.5|2)\.\s*Story Board/i);
    const sFileIndex = content.search(/## Section (?:2|3|4)\.\s*File Changes/i);
    const sTestIndex = content.search(/## Section (?:3|4)\.\s*Test Cases/i);

    if (s1Index === -1) errors.push('Missing ## Section 1. Directory Structure Changes');
    if (sStoryIndex === -1) errors.push('Missing ## Section 2. Story Board');
    if (sFileIndex === -1) errors.push('Missing ## Section 4 (or 2/3). File Changes');
    if (sTestIndex === -1) errors.push('Missing ## Section 3 (or 4). Test Cases & Verification Matrix');

    const sFileContent =
        sFileIndex !== -1 ? (sTestIndex > sFileIndex ? content.slice(sFileIndex, sTestIndex) : content.slice(sFileIndex)) : '';
    const taskCount = sFileContent ? validateTaskBlocks(sFileContent, errors, warnings, true) : 0;
    validateDirectoryTree(content, sFileContent, errors);

    const mermaidRes = validateMermaidBlocks(content);
    errors.push(...mermaidRes.errors);

    return { valid: errors.length === 0, taskCount, errors, warnings };
}

export function validateDebugDoc(content) {
    const errors = [];
    const warnings = [];
    extractFrontmatter(content, 'debug.md', ['status'], errors);

    const s1Index = content.search(/## Section 1\.\s*(?:Diagnosis|Reproduction & Root Cause)/i);
    const sFileIndex = content.search(/## Section (?:2|3|4)\.\s*(?:Patch File Task Blocks|File Changes)/i);
    const sTestIndex = content.search(/## Section (?:3|4)\.\s*(?:Test Cases|Verification)/i);

    if (s1Index === -1) errors.push('Missing ## Section 1. Diagnosis & Directory Structure Changes');
    if (sFileIndex === -1) errors.push('Missing ## Section 4 (or 2). File Changes');
    const s3Matches = [...content.matchAll(/^## Section 3\.\s*[^\r\n]+/gim)];
    if (s3Matches.length > 1) errors.push('Duplicate Section 3 heading detected in debug.md');
    else if (s3Matches.length === 0 && sTestIndex === -1) errors.push('Missing ## Section 3 (or 4). Test Cases & Verification Matrix');

    const sFileContent =
        sFileIndex !== -1 ? (sTestIndex > sFileIndex ? content.slice(sFileIndex, sTestIndex) : content.slice(sFileIndex)) : '';
    const taskCount = sFileContent ? validateTaskBlocks(sFileContent, errors, warnings, false) : 0;
    validateDirectoryTree(content, sFileContent, errors);

    const mermaidRes = validateMermaidBlocks(content);
    errors.push(...mermaidRes.errors);

    return { valid: errors.length === 0, taskCount, errors, warnings };
}

export function validateReviewDoc(content) {
    const errors = [];
    const findingMatches = [...content.matchAll(/### ((?:FINDING|REV-[A-Z]+|OCR-[A-Z]+)-\d+)\s*[:—-]\s*([^\r\n]+)/g)];
    const statusCounts = {};

    findingMatches.forEach((m) => {
        const findingId = m[1];
        const blockContent = content.slice(m.index);
        const statusMatch = blockContent.match(/-\s*\*\*Status\*\*:\s*`?([A-Z_]+)`?/i);
        const status = statusMatch ? statusMatch[1].toUpperCase() : 'UNKNOWN';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
        if ((status === 'OPEN' || status === 'SELECTED') && !/```diff[\s\S]*?```/i.test(blockContent)) {
            errors.push(`${findingId}: Open/Selected finding missing executable unified diff`);
        }
    });

    if (/^incomplete:\s*true/m.test(content) && /^verdict:\s*APPROVE/m.test(content)) {
        errors.push('Fail-closed violation: incomplete review cannot carry verdict APPROVE');
    }
    if (findingMatches.length === 0 && !content.includes('Zero actionable findings')) {
        errors.push('Review document contains no structured findings');
    }
    const mermaidRes = validateMermaidBlocks(content);
    errors.push(...mermaidRes.errors);

    return { valid: errors.length === 0, totalFindings: findingMatches.length, statusCounts, errors };
}

export function validateTaskDocByPath(filePath, content, options = {}) {
    const normalized = String(filePath || '').replace(/\\/g, '/');
    const match = normalized.match(TASK_DOC_PATH_REGEX);
    if (!match) return { checked: false, valid: true, errors: [], warnings: [] };

    const kind = match[1].toLowerCase();
    if (options.isPartialEdit) {
        const mermaidRes = validateMermaidBlocks(content);
        return { checked: true, kind, valid: mermaidRes.valid, errors: mermaidRes.errors, warnings: [] };
    }

    const validators = {
        concept: validateConceptDoc,
        plan: validatePlanDoc,
        debug: validateDebugDoc,
        review: validateReviewDoc,
    };
    const res = validators[kind](content);
    return { checked: true, kind, ...res };
}
