// Tasks, archives, rules and INDEX.md of the shown project. Files are the only source of state.
import { div } from "gpui-kit";
import { Input, InputState, h_flex, v_flex } from "gpui-base";
import { readTextFile, theme } from "herdr";
import { TASK_STATES, buildBoard, frontmatterStatus } from "../model.js";
import { RepoPanel, baseName, button, card, icon, listFiles, note, openFile } from "../repo.js";

export class Board extends RepoPanel {
  pollMs = 10000;

  init(cx) {
    this.closed = new Set(["archives", "rules"]);
    this.input = InputState.new({ placeholder: "Tìm task, archive, rule…" });
    this.input.on("change", (_event, cx) => cx.notify());
    super.init(cx);
  }

  watchDir(root) {
    return `${root}/only-one`;
  }

  async read(root) {
    // No exclude flags: a project may ignore only-one/tasks, and the board still shows it.
    const [known, deleted] = [await listFiles(root, ["-c", "-o", "--", "only-one"]), new Set(await listFiles(root, ["-d", "--", "only-one"]))];
    const paths = [...new Set(known)].filter((path) => path.endsWith(".md") && !deleted.has(path));
    const statuses = {};
    for (const path of paths.filter((item) => /^only-one\/tasks\/[^/]+\/(plan|debug)\.md$/.test(item))) {
      statuses[path] = frontmatterStatus(await readTextFile(`${root}/${path}`).catch(() => null));
    }
    return { found: known.length > deleted.size, ...buildBoard(paths, statuses) };
  }

  toggle(id, cx) {
    if (!this.closed.delete(id)) this.closed.add(id);
    cx.notify();
  }

  row(path, label, depth) {
    const t = theme(), root = this.root;
    return h_flex().id(`doc-${path}`).h(26).flex_none().pl(10 + depth * 16).pr(8).gap(7).items_center().rounded(6).cursor_pointer()
      .hover((s) => s.bg(t.hover)).on_click(() => openFile(root, path)).child(icon("file")).child(div().min_w(0).truncate().child(label));
  }

  head(id, label, count, depth) {
    const t = theme(), open = !this.closed.has(id);
    return h_flex().id(`head-${id}`).h(27).flex_none().pl(4 + depth * 16).pr(8).gap(6).items_center().rounded(6).cursor_pointer()
      .hover((s) => s.bg(t.hover)).on_click((_e, cx) => this.toggle(id, cx))
      .child(icon(open ? "chevron-down" : "chevron-right")).child(div().flex_1().min_w(0).truncate().child(label))
      .when(count !== null, (el) => el.child(div().text_size(11).text_color(t.dim).child(String(count))));
  }

  rows() {
    const query = this.input.value().trim().toLowerCase();
    const match = (text) => text.toLowerCase().includes(query);
    const board = this.data, out = [];
    const tasks = board.tasks.filter((task) => match(task.name));
    out.push(this.head("tasks", "Tasks", tasks.length, 0));
    if (!this.closed.has("tasks")) {
      if (!board.tasks.length) out.push(note("Chưa có task. Chạy /only-one-idea để tạo task đầu tiên."));
      for (const state of TASK_STATES) {
        const group = tasks.filter((task) => task.state === state.id);
        if (!group.length) continue;
        out.push(this.head(`state-${state.id}`, state.label, group.length, 1));
        if (this.closed.has(`state-${state.id}`)) continue;
        for (const task of group) {
          out.push(this.head(`task-${task.name}`, task.name.replace(/^\d{12}-/, ""), null, 2));
          if (!this.closed.has(`task-${task.name}`)) out.push(...task.docs.map((path) => this.row(path, baseName(path), 3)));
        }
      }
    }
    for (const [id, label, all] of [["archives", "Archives", board.archives], ["rules", "Rules", board.rules]]) {
      const shown = all.filter((path) => match(baseName(path)));
      out.push(this.head(id, label, shown.length, 0));
      // A search opens the closed sections that hold a match.
      if (!this.closed.has(id) || (query && shown.length)) out.push(...shown.map((path) => this.row(path, baseName(path), 1)));
    }
    if (board.index && match("index.md")) out.push(this.row(board.index, "INDEX.md", 0));
    return out;
  }

  render(cx) {
    this.follow(cx);
    const t = theme();
    const refresh = button("board-refresh", "Tải lại", (_e, cx) => cx.spawn((cx) => this.refresh(cx)));
    const body = [];
    if (this.error) body.push(note(`Không đọc được board: ${this.error}`));
    if (!this.data) body.push(note(this.message));
    else if (!this.data.found) body.push(note("Dự án chưa dùng only-one. Chạy: only-one setup --combo only-one-setup"));
    else {
      body.push(div().flex_none().mx(8).mt(8).px(8).h(28).rounded(6).border_1().border_color(t.input).child(Input.new(this.input)));
      body.push(v_flex().id("board-list").flex_1().min_h(0).overflow_y_scrollbar().p(6).children(this.rows()));
    }
    return card("board", "Board", [refresh], body);
  }
}
