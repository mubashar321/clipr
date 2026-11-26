import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";

export function createToaster(host) {
  let current = null;
  let timer = 0;

  function dismiss() {
    clearTimeout(timer);
    if (!current) return;
    const leaving = current;
    current = null;
    leaving.classList.add("is-leaving");
    setTimeout(() => leaving.remove(), 180);
  }

  function show(message, { action, tone = "neutral", duration = 4200 } = {}) {
    dismiss();
    const button = action
      ? h(
          "button",
          {
            type: "button",
            className: "toast-action",
            onClick: () => {
              dismiss();
              action.run();
            },
          },
          action.icon ? h("span", { html: icon(action.icon, 15) }) : null,
          action.label,
        )
      : null;
    current = h("div", { className: `toast toast-${tone}`, role: "status" }, h("span", { className: "toast-text" }, message), button);
    host.append(current);
    timer = setTimeout(dismiss, duration);
    return dismiss;
  }

  return { show, dismiss };
}
