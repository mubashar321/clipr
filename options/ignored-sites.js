import { normalizeHost, writeSettings } from "../store/settings.js";
import { faviconUrl, h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";

export function ignoredSites(settings) {
  let hosts = [...settings.ignoredHosts];
  const list = h("ul", { className: "site-list", "aria-label": "Ignored sites" });
  const input = h("input", { type: "text", placeholder: "bank.com or https://vault.example.com", "aria-label": "Site to ignore", spellcheck: "false" });
  const error = h("p", { className: "field-error", role: "alert" });

  function persist() {
    writeSettings({ ignoredHosts: hosts });
    paint();
  }

  function paint() {
    list.replaceChildren(
      ...(hosts.length
        ? hosts.map((host) =>
            h(
              "li",
              { className: "site" },
              h("img", { src: faviconUrl(`https://${host}`, 16), alt: "", width: "16", height: "16" }),
              h("span", {}, host),
              h("button", {
                type: "button",
                className: "site-remove",
                "aria-label": `Stop ignoring ${host}`,
                title: "Remove",
                html: icon("close", 14),
                onClick: () => {
                  hosts = hosts.filter((candidate) => candidate !== host);
                  persist();
                },
              }),
            ),
          )
        : [h("li", { className: "site-empty" }, "No ignored sites. Copies are saved everywhere.")]),
    );
  }

  function add(event) {
    event.preventDefault();
    const host = normalizeHost(input.value);
    if (!host || !host.includes(".")) {
      error.textContent = "Enter a site like bank.com";
      return;
    }
    error.textContent = "";
    input.value = "";
    if (!hosts.includes(host)) hosts = [...hosts, host].sort();
    persist();
  }

  paint();
  return h(
    "div",
    { className: "ignored" },
    h("form", { className: "site-form", onSubmit: add }, input, h("button", { type: "submit", className: "button button-secondary" }, "Ignore site")),
    error,
    list,
  );
}
