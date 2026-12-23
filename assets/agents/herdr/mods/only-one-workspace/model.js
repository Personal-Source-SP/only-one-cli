// Pure parsing and decisions. No Herdr imports, so Vitest can load this file.

export const TASK_STATES = [
  { id: "active", label: "Đang làm" },
  { id: "planned", label: "Đã có kế hoạch" },
  { id: "concept", label: "Ý tưởng" },
  { id: "verified", label: "Đã kiểm chứng" },
  { id: "unknown", label: "Không rõ" },
];

export const AGENT_STATES = [
  { id: "working", label: "đang chạy" },
  { id: "blocked", label: "chờ bạn" },
  { id: "done", label: "vừa xong" },
  { id: "idle", label: "rảnh" },
];

const after = (entry, fields) => entry.split(" ").slice(fields).join(" ");

/** Reads `git status --porcelain=v2 --branch -z --no-renames`. */
export function parseStatus(raw) {
  const status = { branch: null, upstream: null, ahead: 0, behind: 0, marks: {} };
  for (const entry of raw.split("\0")) {
    if (entry.startsWith("# branch.head ")) {
      const head = after(entry, 2);
      status.branch = head === "(detached)" ? null : head;
    } else if (entry.startsWith("# branch.upstream ")) {
      status.upstream = after(entry, 2);
    } else if (entry.startsWith("# branch.ab ")) {
      const counts = /\+(\d+) -(\d+)/.exec(entry);
      if (counts) [status.ahead, status.behind] = [Number(counts[1]), Number(counts[2])];
    } else if (entry.startsWith("? ")) {
      status.marks[after(entry, 1)] = "A";
    } else if (entry.startsWith("u ")) {
      status.marks[after(entry, 10)] = "U";
    } else if (entry.startsWith("1 ")) {
      const xy = entry.split(" ")[1];
      status.marks[after(entry, 8)] = xy.includes("D") ? "D" : xy.includes("A") ? "A" : "M";
    }
  }
  return status;
}

/** Why pull cannot run now, or null. */
export function pullBlock(status) {
  if (!status.branch) return "Repo không đứng trên nhánh nào (detached HEAD).";
  if (!status.upstream) return "Nhánh chưa có upstream.";
  if (status.ahead && status.behind) return "Nhánh đã phân kỳ. Hãy merge hoặc rebase thủ công.";
  if (!status.behind) return "Không có commit mới để pull.";
  return null;
}

/** Why push cannot run now, or null. */
export function pushBlock(status) {
  if (!status.branch) return "Repo không đứng trên nhánh nào (detached HEAD).";
  if (!status.upstream) return "Nhánh chưa có upstream.";
  if (status.behind) return "Remote có commit mới. Hãy pull trước.";
  if (!status.ahead) return "Không có commit để push.";
  return null;
}

export const isMainRef = (ref) => /^refs\/heads\/(main|master)$/.test(ref);

/** Accepts only a path that stays inside the repository. */
export function isSafePath(path) {
  if (typeof path !== "string" || !path || path.includes("\0")) return false;
  if (/^([/\\]|[A-Za-z]:)/.test(path)) return false;
  return !path.split(/[\\/]/).some((part) => part === ".." || part === "." || part === "");
}

/** Builds a folder tree. A path ending in "/" is a folder Git did not list. */
export function buildTree(paths) {
  const root = { name: "", path: "", dir: true, closed: false, children: new Map() };
  for (const raw of paths) {
    const parts = raw.split("/").filter(Boolean);
    let node = root;
    parts.forEach((name, index) => {
      const last = index === parts.length - 1;
      let child = node.children.get(name);
      if (!child) {
        child = { name, path: node.path ? `${node.path}/${name}` : name, dir: false, closed: false, children: new Map() };
        node.children.set(name, child);
      }
      if (!last) child.dir = true;
      else if (raw.endsWith("/")) child.dir = child.closed = true;
      node = child;
    });
  }
  return root;
}

/** Flattens the visible part of the tree. A query opens every matching folder. */
export function treeRows(root, open, query = "", limit = 1500) {
  const needle = query.trim().toLowerCase();
  const rows = [];
  let truncated = false;
  const hit = (node) => node.path.toLowerCase().includes(needle) || [...node.children.values()].some(hit);
  const walk = (node, depth) => {
    const children = [...node.children.values()].sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name));
    for (const child of children) {
      if (needle && !hit(child)) continue;
      if (rows.length >= limit) {
        truncated = true;
        return;
      }
      const expanded = child.dir && !child.closed && (Boolean(needle) || open.has(child.path));
      rows.push({ name: child.name, path: child.path, dir: child.dir, closed: child.closed, expanded, depth });
      if (expanded) walk(child, depth + 1);
    }
  };
  walk(root, 0);
  return { rows, truncated };
}

/** Folders that hold a changed file. */
export function changedFolders(marks) {
  const folders = new Set();
  for (const path of Object.keys(marks)) {
    const parts = path.split("/");
    for (let i = 1; i < parts.length; i++) folders.add(parts.slice(0, i).join("/"));
  }
  return folders;
}

/** The `status` value of a Markdown file's front matter, or null. */
export function frontmatterStatus(text) {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text ?? "");
  return /^status:\s*([\w-]+)/m.exec(block?.[1] ?? "")?.[1] ?? null;
}

function taskState(docs, statuses) {
  const names = docs.map((path) => path.split("/").pop());
  if (docs.some((path) => statuses[path] === "in-progress")) return "active";
  if (names.includes("evidence.md")) return "verified";
  if (names.includes("plan.md") || names.includes("debug.md")) return "planned";
  return names.includes("concept.md") ? "concept" : "unknown";
}

/** Groups paths under `only-one/`. `statuses` maps a path to its front matter status. */
export function buildBoard(paths, statuses) {
  const folders = new Map();
  const board = { tasks: [], archives: [], rules: [], index: null };
  for (const path of [...paths].sort()) {
    const task = /^only-one\/tasks\/([^/]+)\/([^/]+\.md)$/.exec(path);
    if (task) folders.set(task[1], [...(folders.get(task[1]) ?? []), path]);
    else if (/^only-one\/archives\/[^/]+\.md$/.test(path)) board.archives.push(path);
    else if (/^only-one\/rules\/[^/]+\.md$/.test(path)) board.rules.push(path);
    else if (path === "only-one/INDEX.md") board.index = path;
  }
  for (const [name, docs] of folders) board.tasks.push({ name, docs, state: taskState(docs, statuses) });
  board.tasks.sort((a, b) => b.name.localeCompare(a.name));
  return board;
}

/** Shows front matter as a code block, so it does not render as a heading. */
export const markdownBody = (text) => text.replace(/^---\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/, "```yaml\n$1\n```\n");

export function countAgents(agents) {
  return AGENT_STATES.map((state) => ({ ...state, count: agents.filter((agent) => agent.status === state.id).length }));
}

export function findNode(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

/** The command that hides the right column when Board and File are both hidden. */
export function sideCommand(layout) {
  const [side, board, panel] = ["side", "board", "panel"].map((id) => findNode(layout, id));
  if (!side || !board || !panel) return null;
  const hide = Boolean(board.hidden && panel.hidden);
  if (Boolean(side.hidden) === hide) return null;
  return { name: hide ? "layout.hide" : "layout.show", args: { id: "side" } };
}
