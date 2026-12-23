// What the panels share: the shown repository, its refresh loop and small UI parts.
import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { exec, focused, panes, run, spaces, theme, watchFolder, window } from "herdr";
import { parseStatus } from "./model.js";

export const MOD = "only-one-workspace";

export const git = (root, args, options = {}) => exec("git", args, { cwd: root, ...options });

/** Reads never refresh the index or take a lock, so they cannot disturb an agent. */
export async function gitRead(root, args) {
  const result = await git(root, ["--no-optional-locks", "-c", "core.fsmonitor=false", ...args]);
  if (result.code !== 0) throw new Error(result.stderr.trim() || "Lệnh Git thất bại");
  return result.stdout;
}

export const readStatus = async (root) =>
  parseStatus(await gitRead(root, ["status", "--porcelain=v2", "--branch", "-z", "--no-renames", "--untracked-files=all"]));

export const listFiles = async (root, args) => (await gitRead(root, ["ls-files", "-z", ...args])).split("\0").filter(Boolean);

export const baseName = (path) => path.split("/").pop();

export function openFile(root, path) {
  // The name starts with the file, so a truncated tab stays readable. The root keeps worktrees apart.
  const name = `${baseName(path)} — ${baseName(root)}/${path}`;
  const tab = spaces().find((space) => space.active)?.tabs.find((item) => item.named && item.name === name);
  if (tab) run("tab.select", { id: tab.id });
  else run("tab.new", { name, mod: MOD, props: { view: "editor", root, path } });
}

function place(last) {
  const space = spaces().find((item) => item.active);
  if (!space) return null;
  if (space.machine) return { space: space.id, remote: true, cwd: null };
  const focus = focused();
  const pane = focus?.pane ? panes().find((item) => item.pane === focus.pane) : null;
  // A mod pane has no folder. Keep the folder shown before it.
  const kept = last?.space === space.id ? last.cwd : space.folder;
  return { space: space.id, remote: false, cwd: pane?.cwd || focus?.cwd || kept || null };
}

export class RepoPanel {
  pollMs = 5000;

  init(cx) {
    this.message = "Đang tải…";
    this.data = null;
    this.follow(cx);
    cx.timer.every(this.pollMs, (cx) => this.tick(cx));
  }

  /** Subclasses return what they draw for `root`. */
  async read(_root) {
    return null;
  }

  watchDir() {
    return null;
  }

  tick(cx) {
    if (window()?.active === false) return;
    if (!this.watching) this.watch(cx);
    cx.spawn((cx) => this.refresh(cx));
  }

  follow(cx) {
    const next = place(this.place);
    const key = JSON.stringify(next);
    if (key === this.key) return;
    this.key = key;
    this.place = next;
    cx.spawn(async (cx) => {
      let root = null;
      if (next?.cwd) {
        const top = await git(next.cwd, ["rev-parse", "--show-toplevel"]).catch(() => null);
        if (top?.code === 0) root = top.stdout.trim();
      }
      if (this.key !== key) return;
      this.message = next?.remote ? "Chỉ hỗ trợ dự án trên máy này." : root ? "Đang tải…" : "Thư mục này không phải Git repo.";
      if (root !== this.root) {
        this.root = root;
        this.data = null;
        this.signature = null;
        this.watch(cx);
      }
      await this.refresh(cx);
      cx.notify();
    });
  }

  watch(cx) {
    this.watching?.cancel();
    this.watching = null;
    const root = this.root;
    const dir = root && this.watchDir(root);
    if (!dir) return;
    cx.spawn(async (cx) => {
      let pending = null;
      try {
        while (this.root === root) {
          pending = this.watching = watchFolder(dir);
          const paths = await pending;
          if (this.watching !== pending || !paths.length) return;
          await this.refresh(cx);
        }
      } catch {
        // The folder is absent or the watch was reclaimed. The next tick tries again.
      } finally {
        if (this.watching === pending) this.watching = null;
      }
    });
  }

  async refresh(cx) {
    this.again = true;
    if (this.busy) return;
    this.busy = true;
    try {
      while (this.again) {
        this.again = false;
        const root = this.root;
        if (!root) break;
        const data = await this.read(root);
        if (root !== this.root) {
          this.again = true;
          continue;
        }
        const signature = JSON.stringify(data);
        if (signature !== this.signature || this.error) {
          this.signature = signature;
          this.data = data;
          this.error = null;
          cx.notify();
        }
      }
    } catch (error) {
      this.error = String(error?.message ?? error);
      cx.notify();
    } finally {
      this.busy = false;
    }
  }

  close() {
    this.watching?.cancel();
  }
}

export function button(id, label, onClick, { on = false, dim = false } = {}) {
  const t = theme();
  return h_flex().id(id).h(24).px(8).gap(5).flex_none().items_center().rounded(6).cursor_pointer().text_size(12)
    .bg(on ? t.selected : t.raised).text_color(dim ? t.dim : t.foreground).hover((s) => s.bg(t.hover))
    .on_click(onClick).child(label);
}

export function card(id, title, tools, body) {
  const t = theme();
  return v_flex().id(id).size_full().min_h(0).rounded(10).overflow_hidden().bg(t.background).border_1().border_color(t.border)
    .text_color(t.foreground).text_size(13)
    .child(h_flex().h(40).flex_none().px(12).gap(8).items_center().border_b(1).border_color(t.border)
      .child(div().flex_1().min_w(0).truncate().font_semibold().child(title)).children(tools))
    .children(body);
}

export const note = (text) => div().p(10).text_size(12).text_color(theme().dim).child(text);

export const icon = (name) => svg(`mods/files/${name}.svg`).size(13).flex_none().text_color(theme().muted);
