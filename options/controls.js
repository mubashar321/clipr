import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";

export function switchControl({ label, checked, onChange }) {
  const button = h("button", {
    type: "button",
    role: "switch",
    className: "switch",
    "aria-checked": String(checked),
    "aria-label": label,
    onClick: () => {
      const next = button.getAttribute("aria-checked") !== "true";
      button.setAttribute("aria-checked", String(next));
      onChange(next);
    },
  });
  return button;
}

export function segmented({ label, options, value, onChange }) {
  const group = h("div", { className: "segmented", role: "radiogroup", "aria-label": label });
  const buttons = options.map((option) =>
    h(
      "button",
      {
        type: "button",
        role: "radio",
        "aria-checked": String(option.value === value),
        onClick: () => {
          for (const button of buttons) button.setAttribute("aria-checked", String(button === buttons[options.indexOf(option)]));
          onChange(option.value);
        },
      },
      option.label,
    ),
  );
  group.append(...buttons);
  return group;
}

export function settingRow({ title, description, control }) {
  return h(
    "div",
    { className: "setting" },
    h("div", { className: "setting-text" }, h("div", { className: "setting-title" }, title), description ? h("div", { className: "setting-description" }, description) : null),
    h("div", { className: "setting-control" }, control),
  );
}

export function card({ iconName, title, subtitle, children }) {
  return h(
    "section",
    { className: "card" },
    h(
      "header",
      { className: "card-header" },
      h("span", { className: "card-icon", html: icon(iconName, 18) }),
      h("div", {}, h("h2", {}, title), subtitle ? h("p", {}, subtitle) : null),
    ),
    h("div", { className: "card-body" }, ...children),
  );
}

export function button({ label, iconName, onClick, tone = "secondary" }) {
  return h("button", { type: "button", className: `button button-${tone}`, onClick }, iconName ? h("span", { html: icon(iconName, 16) }) : null, label);
}
