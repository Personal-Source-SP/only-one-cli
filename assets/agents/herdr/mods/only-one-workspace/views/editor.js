// One file in a tab: rendered Markdown, a text editor, save and move to Trash.
import { div } from "gpui-kit";
import { Editor, EditorState, TextView, h_flex, v_flex } from "gpui-base";
import { exec, nextCommand, notify, openOverlay, props, readTextFile, settings, theme, window, writeTextFile } from "herdr";
import { isSafePath, markdownBody } from "../model.js";
import { MOD, button, note } from "../repo.js";

const LANGUAGES = { ts: "js", tsx: "js", mts: "js", cts: "js", jsx: "js", mjs: "js", cjs: "js", toml: "yaml", yml: "yaml", jsonc: "json", vue: "html", svelte: "html" };

export class FileEditor {
  init(cx) {
    const { root, path } = props();
    this.path = path;
    this.file = isSafePath(path) ? `${root}/${path}` : null;
    this.markdown = /\.(md|markdown)$/i.test(path ?? "");
    this.mode = this.markdown ? "view" : "edit";
    this.message = this.file ? "Đang tải…" : "Đường dẫn nằm ngoài dự án.";
    this.focus = cx.focus_handle();
    if (!this.file) return;
    cx.spawn((cx) => this.load(cx));
    cx.timer.every(1000, (cx) => this.tick(cx));
    cx.spawn(async (cx) => {
      for (;;) {
        const command = await nextCommand();
        if (command !== "delete-confirmed" || !this.deleting) continue;
        this.deleting = false;
        await this.trash(cx);
      }
    });
  }

  newState(value, readonly) {
    const t = theme(), extension = this.path.split(".").pop().toLowerCase();
    return EditorState.new({
      language: LANGUAGES[extension] ?? extension, value, readonly, font_family: settings().font_family,
      syntax: { keyword: t.ansi5, string: t.ansi2, comment: t.dim, function: t.ansi4, type: t.ansi3, number: t.ansi1, constant: t.ansi6 },
    });
  }

  draft() {
    try {
      return JSON.parse(localStorage.getItem("draft"));
    } catch {
      return null;
    }
  }

  async load(cx) {
    try {
      const text = await readTextFile(this.file);
      const draft = this.draft();
      if (text === null && !draft) this.message = "File không còn tồn tại.";
      else if (text?.includes("\0")) this.message = "File nhị phân, không xem được.";
      else this.show(text, draft);
    } catch {
      this.message = "Không mở được file: file nhị phân, lớn hơn 1 MB hoặc không có quyền đọc.";
    }
    cx.notify();
  }

  show(text, draft) {
    this.state?.release();
    this.base = draft ? draft.base : text;
    this.disk = text;
    const value = draft ? draft.text : text;
    this.state = this.newState(value, false);
    // The editor may normalize line endings. Saving would then rewrite the whole file.
    this.locked = this.state.value() !== value;
    if (this.locked) {
      this.state.release();
      this.state = this.newState(value, true);
    }
    this.dirty = Boolean(draft);
    this.state.on("change", (_event, cx) => {
      if (this.locked) return;
      this.dirty = this.state.value() !== this.base;
      this.unsavedDraft = true;
      cx.notify();
    });
  }

  storeDraft() {
    this.unsavedDraft = false;
    if (this.dirty) localStorage.setItem("draft", JSON.stringify({ base: this.base, text: this.state.value() }));
    else localStorage.removeItem("draft");
  }

  tick(cx) {
    if (!this.state) return;
    if (this.unsavedDraft) this.storeDraft();
    if (this.reading || this.saving || window()?.active === false) return;
    this.reading = true;
    cx.spawn(async (cx) => {
      try {
        const text = await readTextFile(this.file);
        if (this.saving || !this.state || text === this.disk) return;
        this.disk = text;
        if (!this.dirty && text !== null) this.show(text, null);
        cx.notify();
      } catch {
        // A file that is being replaced can fail one read. The next tick reads again.
      } finally {
        this.reading = false;
      }
    });
  }

  conflict() {
    return this.dirty && this.disk !== this.base;
  }

  save(cx) {
    if (!this.dirty || this.locked || this.saving) return;
    if (this.conflict()) {
      notify({ title: "Chưa lưu", body: "File đã đổi trên đĩa. Hãy chọn bản cần giữ.", level: "warning" });
      return;
    }
    const text = this.state.value();
    this.saving = true;
    cx.spawn(async (cx) => {
      try {
        // Herdr refuses the write when the file no longer matches `base`.
        await writeTextFile(this.file, text, this.base);
        this.base = this.disk = text;
        this.dirty = this.state.value() !== text;
        this.storeDraft();
      } catch (error) {
        notify({ title: "Lưu thất bại", body: String(error?.message ?? error), level: "error" });
      } finally {
        this.saving = false;
        cx.notify();
      }
    });
  }

  /** Keeps the person's text. The next save replaces the version on disk. */
  keepMine(cx) {
    this.base = this.disk;
    this.dirty = this.state.value() !== this.base;
    this.closeDisk();
    this.storeDraft();
    cx.notify();
  }

  takeDisk(cx) {
    this.closeDisk();
    this.dirty = false;
    this.storeDraft();
    this.show(this.disk, null);
    cx.notify();
  }

  toggleDisk(cx) {
    if (this.diskState) this.closeDisk();
    else this.diskState = this.newState(this.disk ?? "", true);
    cx.notify();
  }

  closeDisk() {
    this.diskState?.release();
    this.diskState = null;
  }

  askTrash() {
    this.deleting = true;
    openOverlay({
      mod: "confirm", kind: "dialog", width: 440, height: 190,
      props: { title: "Chuyển vào Thùng rác?", detail: this.path, command: { name: `${MOD}.delete-confirmed` } },
    });
  }

  async trash(cx) {
    const command = { macos: ["/usr/bin/trash", [this.file]], linux: ["gio", ["trash", this.file]] }[window()?.platform];
    try {
      if (!command) throw new Error("Chưa hỗ trợ xoá file trên hệ điều hành này.");
      const result = await exec(command[0], command[1]);
      if (result.code !== 0) throw new Error(result.stderr.trim() || "Không chuyển được file vào Thùng rác.");
      this.closeDisk();
      this.dirty = false;
      this.storeDraft();
      this.state?.release();
      this.state = null;
      this.message = "File đã được chuyển vào Thùng rác.";
    } catch (error) {
      notify({ title: "Xoá thất bại", body: String(error?.message ?? error), level: "error" });
    }
    cx.notify();
  }

  close() {
    if (this.state && this.unsavedDraft) this.storeDraft();
  }

  conflictBar() {
    const t = theme();
    return h_flex().flex_none().px(12).py(6).gap(8).items_center().flex_wrap().bg(t.surface).text_size(12)
      .child(div().text_color(t.blocked).child(this.disk === null ? "File đã bị xoá trên đĩa." : "File đã đổi trên đĩa."))
      .when(this.disk !== null, (el) => el
        .child(button("disk-view", this.diskState ? "Xem bản của tôi" : "Xem bản trên đĩa", (_e, cx) => this.toggleDisk(cx)))
        .child(button("disk-take", "Lấy bản trên đĩa", (_e, cx) => this.takeDisk(cx))))
      .child(button("disk-keep", "Giữ bản của tôi", (_e, cx) => this.keepMine(cx)));
  }

  content() {
    if (!this.state) return note(this.message);
    if (this.mode === "view" && !this.diskState) {
      return v_flex().id("editor-markdown").flex_1().min_h(0).overflow_y_scrollbar().p(16)
        .child(TextView.markdown("markdown", markdownBody(this.state.value())).raw_html(false).scrollable(false).selectable(true));
    }
    const font = settings();
    return Editor.new(this.diskState ?? this.state).font_family(font.font_family).text_size(font.font_size).flex_1().min_h(0);
  }

  render() {
    const t = theme(), open = Boolean(this.state);
    return v_flex().id("editor").size_full().min_h(0).bg(t.background).text_color(t.foreground).text_size(13)
      .track_focus(this.focus)
      .on_key_down((event, cx) => {
        if (event.keystroke !== "cmd-s" && event.keystroke !== "ctrl-s") return;
        this.save(cx);
        cx.stop_propagation();
      })
      .child(h_flex().h(38).flex_none().px(12).gap(8).items_center().border_b(1).border_color(t.border)
        .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(`${this.path ?? ""}${this.dirty ? "  • chưa lưu" : ""}`))
        .when(open && this.locked, (el) => el.child(div().text_size(12).text_color(t.dim).child("Chỉ đọc: ký tự xuống dòng không được giữ nguyên")))
        .when(open && this.markdown, (el) => el
          .child(button("mode-view", "Xem", (_e, cx) => { this.mode = "view"; cx.notify(); }, { on: this.mode === "view" }))
          .child(button("mode-edit", "Sửa", (_e, cx) => { this.mode = "edit"; cx.notify(); }, { on: this.mode === "edit" })))
        .when(open && !this.locked, (el) => el.child(button("file-save", "Lưu", (_e, cx) => this.save(cx), { dim: !this.dirty })))
        .when(open, (el) => el.child(button("file-trash", "Xoá", () => this.askTrash()))))
      .when(open && this.conflict(), (el) => el.child(this.conflictBar()))
      .child(this.content());
  }
}
