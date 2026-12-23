// Counts agents by state. Herdr's own agents list sits below it.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, theme } from "herdr";
import { countAgents } from "../model.js";

export class AgentSummary {
  render() {
    const t = theme();
    return h_flex().id("agent-summary").size_full().px(12).gap(10).items_center().flex_wrap().bg(t.chrome).text_size(11.5)
      .children(countAgents(agents()).map(({ id, label, count }) =>
        h_flex().gap(5).items_center().text_color(count ? t.foreground : t.dim)
          .child(div().size(7).flex_none().rounded(4).bg(t[id]))
          .child(`${count} ${label}`)));
  }
}
