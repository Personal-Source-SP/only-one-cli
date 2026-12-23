// The source tree. Git lists the files, so ignored folders stay out until asked for.
import { div } from "gpui-kit";
import { Input, InputState, h_flex, v_flex } from "gpui-base";
import { theme } from "herdr";
import { buildTree, changedFolders, treeRows } from "../model.js";
import { RepoPanel, baseName, button, card, icon, listFiles, note, openFile, readStatus } from "../repo.js";

export class Files extends RepoPanel {
  init(cx) {
    this.open = new Set();
    this.ignored = localStorage.getItem("ignored") === "true";
    this.input = InputState.new({ placeholder: "Tìm file…" });
    this.input.on("change", (_event, cx) => cx.notify());
    super.init(cx);
  }

  async read(root) {
    const paths = await listFiles(root, ["-c", "-o", "--exclude-standard"]);
    if (this.ignored) paths.push(...(await listFiles(root, ["-o", "-i", "--exclude-standard", "--directory"])));
    return { paths, marks: (await readStatus(root)).marks };
  }

  toggleIgnored(cx) {
    this.ignored = !this.ignored;
    localStorage.setItem("ignored", String(this.ignored));
    cx.spawn((cx) => this.refresh(cx));
    cx.notify();
  }

  toggle(path, cx) {
    if (!this.open.delete(path)) this.open.add(path);
    cx.notify();
  }

  row(item, folders) {
    const t = theme(), root = this.root;
    const mark = this.data.marks[item.path];
    const color = mark === "A" ? t.ansi2 : mark === "D" || mark === "U" ? t.ansi1 : mark || folders.has(item.path) ? t.ansi3 : t.foreground;
    return h_flex().id(`file-${item.path}`).h(26).flex_none().pl(6 + item.depth * 15).pr(8).gap(6).items_center().rounded(6).cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click((_e, cx) => {
        if (!item.dir) openFile(root, item.path);
        else if (!item.closed) this.toggle(item.path, cx);
      })
      .child(item.dir && !item.closed ? icon(item.expanded ? "chevron-down" : "chevron-right") : div().w(13).flex_none())
      .child(icon(item.dir ? "folder" : "file"))
      .child(div().flex_1().min_w(0).truncate().text_color(item.closed ? t.dim : color).child(item.name))
      .when(Boolean(mark), (el) => el.child(div().text_size(11).text_color(color).child(mark)));
  }

  render(cx) {
    this.follow(cx);
    const t = theme(), body = [];
    if (this.error) body.push(note(`Không đọc được file: ${this.error}`));
    if (!this.data) body.push(note(this.message));
    else {
      // Rebuild the tree only when the data changed.
      if (this.treeOf !== this.data) {
        this.treeOf = this.data;
        this.tree = buildTree(this.data.paths);
        this.folders = changedFolders(this.data.marks);
      }
      const { rows, truncated } = treeRows(this.tree, this.open, this.input.value());
      body.push(div().flex_none().mx(8).mt(8).px(8).h(28).rounded(6).border_1().border_color(t.input).child(Input.new(this.input)));
      body.push(v_flex().id("file-list").flex_1().min_h(0).overflow_y_scrollbar().p(6)
        .children(rows.map((item) => this.row(item, this.folders)))
        .when(!rows.length, (el) => el.child(note("Không có file phù hợp.")))
        .when(truncated, (el) => el.child(note("Danh sách quá dài. Hãy tìm theo tên."))));
    }
    const ignored = button("files-ignored", "File bị ignore", (_e, cx) => this.toggleIgnored(cx), { on: this.ignored });
    return card("files", this.root ? baseName(this.root) : "File", [ignored], body);
  }
}
