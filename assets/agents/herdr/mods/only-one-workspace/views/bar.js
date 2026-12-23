// The branch bar: branch, commit counts, pull, push and panel buttons.
import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, checking, layout, nextCommand, notify, openOverlay, panes, run, shared, theme, window } from "herdr";
import { findNode, isMainRef, pullBlock, pushBlock, sideCommand } from "../model.js";
import { MOD, RepoPanel, baseName, button, git, gitRead, readStatus } from "../repo.js";

const FETCH_MS = 5 * 60 * 1000;
const NETWORK = { timeout: 120000 };

export class GitBar extends RepoPanel {
  init(cx) {
    this.fetched = new Map();
    super.init(cx);
    cx.spawn(async (cx) => {
      for (;;) {
        const command = await nextCommand();
        const pending = this.pending;
        if (command !== "sync-confirmed" || !pending) continue;
        this.pending = null;
        await this.sync(pending, cx);
      }
    });
  }

  read(root) {
    return readStatus(root);
  }

  tick(cx) {
    super.tick(cx);
    cx.spawn((cx) => this.fetch(cx));
  }

  async fetch(cx) {
    const root = this.root;
    if (checking() || !root || !this.data?.upstream || this.syncing || window()?.active === false) return;
    if (Date.now() - (this.fetched.get(root) ?? 0) < FETCH_MS) return;
    this.fetched.set(root, Date.now());
    const result = await git(root, ["-c", "credential.interactive=never", "fetch", "--quiet"], NETWORK).catch(() => null);
    this.fetchFailed = result?.code !== 0;
    await this.refresh(cx);
    cx.notify();
  }

  busyAgents(root) {
    const inside = new Set(panes().filter((pane) => pane.cwd === root || pane.cwd?.startsWith(`${root}/`)).map((pane) => pane.pane));
    return agents().filter((agent) => inside.has(agent.pane) && (agent.status === "working" || agent.status === "blocked"));
  }

  /** Checks the request, then runs it or asks first. */
  ask(action, cx) {
    const { root, data } = this;
    if (!root || !data || this.syncing) return;
    const reason = action === "pull" ? pullBlock(data) : pushBlock(data);
    if (reason) {
      notify({ title: action === "pull" ? "Chưa thể pull" : "Chưa thể push", body: reason, level: "info" });
      return;
    }
    cx.spawn(async (cx) => {
      const request = { action, root, branch: data.branch };
      let detail = null;
      if (action === "pull") {
        const busy = this.busyAgents(root).length;
        if (busy) detail = `${busy} agent đang làm việc trong ${baseName(root)}. Pull sẽ đổi file mà agent đang dùng.`;
      } else {
        try {
          const target = await gitRead(root, ["for-each-ref", "--format=%(upstream:remotename) %(upstream:remoteref)", `refs/heads/${data.branch}`]);
          [request.remote, request.ref] = target.trim().split(" ");
        } catch {
          request.ref = null;
        }
        if (!request.remote || !request.ref) {
          notify({ title: "Chưa thể push", body: "Không đọc được upstream của nhánh.", level: "error" });
          return;
        }
        if (isMainRef(request.ref)) detail = `Push ${data.ahead} commit thẳng lên ${request.remote}/${baseName(request.ref)}.`;
      }
      if (!detail) {
        await this.sync(request, cx);
        return;
      }
      this.pending = request;
      openOverlay({
        mod: "confirm", kind: "dialog", width: 440, height: 190,
        props: { title: action === "pull" ? "Pull khi agent đang chạy?" : "Push lên nhánh chính?", detail, command: { name: `${MOD}.sync-confirmed` } },
      });
    });
  }

  async sync({ action, root, branch, remote, ref }, cx) {
    if (this.syncing) return;
    this.syncing = action;
    cx.notify();
    try {
      // The branch can change while the dialog is open.
      const now = await readStatus(root);
      if (now.branch !== branch) throw new Error(`Nhánh đã đổi từ ${branch} sang ${now.branch ?? "detached HEAD"}. Hãy thử lại.`);
      const args = action === "pull" ? ["pull", "--ff-only"] : ["push", remote, `refs/heads/${branch}:${ref}`];
      const result = await git(root, args, NETWORK);
      if (result.code !== 0) throw new Error(result.stderr.trim().slice(0, 600) || "Lệnh Git thất bại");
      notify({ title: action === "pull" ? "Đã pull" : "Đã push", body: branch, level: "success" });
    } catch (error) {
      notify({ title: action === "pull" ? "Pull thất bại" : "Push thất bại", body: String(error?.message ?? error), level: "error" });
    } finally {
      this.syncing = null;
      await this.refresh(cx);
      cx.notify();
    }
  }

  toggles() {
    const root = layout();
    const board = findNode(root, "board"), panel = findNode(root, "panel"), body = findNode(root, "panel-body");
    const list = [];
    if (board) list.push(button("toggle-board", "Board", () => run("layout.toggle", { id: "board" }), { on: !board.hidden }));
    // Herdr's tab bar already draws these two unless the person turned them off.
    const drawn = shared("workspace.panels") ?? ["files", "changes"];
    for (const [id, label] of [["files", "File"], ["changes", "Git"]]) {
      if (!panel || drawn.includes(id)) continue;
      const on = !panel.hidden && body?.active === id;
      list.push(button(`toggle-${id}`, label, () => {
        if (!on) run("layout.select", { stack: "panel-body", child: id });
        run(on ? "layout.hide" : "layout.show", { id: "panel" });
      }, { on }));
    }
    return list;
  }

  render(cx) {
    this.follow(cx);
    const fix = sideCommand(layout());
    if (fix) run(fix.name, fix.args);
    const t = theme(), data = this.data;
    const status = !data
      ? [div().text_color(t.dim).child(this.error ?? this.message)]
      : [
          svg("mods/workspace-chrome/branch.svg").size(14).flex_none().text_color(t.accent),
          div().max_w(320).truncate().font_semibold().child(data.branch ?? "detached HEAD"),
          div().text_color(t.dim).child(data.upstream ? `pull ${data.behind} · push ${data.ahead}` : "chưa có upstream"),
          button("git-pull", this.syncing === "pull" ? "Đang pull…" : "Pull", (_e, cx) => this.ask("pull", cx), { dim: Boolean(pullBlock(data)) }),
          button("git-push", this.syncing === "push" ? "Đang push…" : "Push", (_e, cx) => this.ask("push", cx), { dim: Boolean(pushBlock(data)) }),
          ...(this.fetchFailed ? [div().text_color(t.blocked).child("Fetch lỗi, số commit có thể cũ")] : []),
        ];
    return h_flex().id("git-bar").size_full().px(12).gap(8).items_center().bg(t.chrome).border_b(1).border_color(t.border).text_size(12.5)
      .child(div().flex_none().text_color(t.muted).child(this.root ? baseName(this.root) : "")).children(status)
      .child(div().flex_1()).children(this.toggles());
  }
}
