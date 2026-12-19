const DEFAULT_STORY_PATTERN = '^(US-\\d+|Story\\s+\\d+|Given\\b)';
const SCENARIO_PATTERNS = {
    happy: /(happy|success|valid|creates?|returns?|allows?|renders?)/i,
    edge: /(edge|empty|boundary|null|undefined|limit|zero)/i,
    error: /(error|fail|invalid|throws?|rejects?|blocks?|forbid)/i,
};

function getStringLiteralValue(node) {
    if (!node) return null;

    if (node.type === 'Literal' && typeof node.value === 'string') return node.value;

    if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
        return node.quasis[0]?.value?.cooked ?? null;
    }

    return null;
}

function collectTestTitles(callbackNode) {
    const titles = [];

    if (!callbackNode || callbackNode.body?.type !== 'BlockStatement') return titles;

    for (const stmt of callbackNode.body.body) {
        if (stmt.type !== 'ExpressionStatement') continue;

        const call = stmt.expression;

        if (call?.type !== 'CallExpression') continue;

        const calleeName = call.callee?.type === 'Identifier' ? call.callee.name : '';

        if (calleeName !== 'it' && calleeName !== 'test') continue;

        const title = getStringLiteralValue(call.arguments[0]);

        if (title) titles.push(title);
    }

    return titles;
}

export const userStoryStructureRule = {
    meta: {
        type: 'suggestion',
        docs: {
            description: 'Enforce User Story / Given-When-Then naming in describe blocks and required scenario groups',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    storyPattern: { type: 'string' },
                    enforceStoryPrefix: { type: 'boolean' },
                    enforceScenarios: { type: 'boolean' },
                    requiredScenarios: { type: 'array', items: { type: 'string', enum: ['happy', 'edge', 'error'] } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            missingStoryPrefix: "Khối describe '{{title}}' phải bắt đầu theo chuẩn User Story / Given-When-Then ({{pattern}}).",
            missingScenarioGroup: "Khối describe '{{title}}' đang thiếu kịch bản nhóm '{{group}}'.",
        },
    },
    create(context) {
        const options = context.options[0] ?? {};
        const storyPattern = options.storyPattern ?? DEFAULT_STORY_PATTERN;
        const storyRegex = new RegExp(storyPattern, 'i');
        const enforceStoryPrefix = options.enforceStoryPrefix !== false;
        const enforceScenarios = options.enforceScenarios !== false;
        const requiredScenarios = options.requiredScenarios ?? ['happy', 'error'];

        return {
            CallExpression(node) {
                if (node.callee?.type !== 'Identifier' || node.callee.name !== 'describe') return;

                const title = getStringLiteralValue(node.arguments[0]);

                if (!title) return;

                if (enforceStoryPrefix && !storyRegex.test(title)) {
                    context.report({ node: node.arguments[0], messageId: 'missingStoryPrefix', data: { title, pattern: storyPattern } });
                }

                if (!enforceScenarios) return;

                const testTitles = collectTestTitles(node.arguments[1]);

                if (testTitles.length === 0) return;

                for (const group of requiredScenarios) {
                    const matcher = SCENARIO_PATTERNS[group];

                    if (matcher && !testTitles.some((t) => matcher.test(t))) {
                        context.report({ node, messageId: 'missingScenarioGroup', data: { title, group } });
                    }
                }
            },
        };
    },
};

export default userStoryStructureRule;
