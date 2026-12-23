// One mod, five views. The layout picks a view with props.view.
import { View, div } from "gpui-kit";
import { props } from "herdr";
import { AgentSummary } from "./views/agents.js";
import { GitBar } from "./views/bar.js";
import { Board } from "./views/board.js";
import { FileEditor } from "./views/editor.js";
import { Files } from "./views/files.js";

const VIEWS = { agents: AgentSummary, bar: GitBar, board: Board, editor: FileEditor, files: Files };

export default class OnlyOneWorkspace extends View {
  init(_props, cx) {
    const Shown = VIEWS[props()?.view ?? "board"];
    this.shown = Shown ? new Shown() : null;
    this.shown?.init?.(cx);
  }

  render(cx) {
    return this.shown ? this.shown.render(cx) : div().p(10).child(`Không có view "${props()?.view}"`);
  }

  close(cx) {
    return this.shown?.close?.(cx);
  }
}
