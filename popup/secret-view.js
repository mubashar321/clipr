import { maskSecret } from "../lib/mask.js";
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";

export function secretView(item) {
  const value = h("code", { className: "secret-value" }, maskSecret(item.text, item.secret));
  let revealed = false;
  const toggle = h("button", {
    type: "button",
    className: "secret-toggle",
    "aria-pressed": "false",
    onClick: () => {
      revealed = !revealed;
      value.textContent = revealed ? item.text : maskSecret(item.text, item.secret);
      value.classList.toggle("is-revealed", revealed);
      toggle.setAttribute("aria-pressed", String(revealed));
      toggle.replaceChildren(h("span", { html: icon(revealed ? "eyeOff" : "eye", 15) }), revealed ? "Hide" : "Show");
    },
  }, h("span", { html: icon("eye", 15) }), "Show");
  return h(
    "div",
    { className: "preview-secret" },
    h("div", { className: "secret-box" }, h("span", { className: "secret-lock", html: icon("lock", 18) }), value, toggle),
    h("p", { className: "secret-note" }, "Hidden so it can't be read over your shoulder. Copy pastes the real value."),
  );
}
