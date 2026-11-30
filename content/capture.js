(() => {
  if (globalThis.__cliprCaptureAlive?.()) return;
  globalThis.__cliprCaptureAlive = () => Boolean(chrome.runtime?.id);

  const TEXT_INPUT_TYPES = new Set(["", "text", "search", "url", "email", "tel", "number"]);
  let pending = null;

  function send(payload, type = "clipr:copied") {
    if (!chrome.runtime?.id) return;
    try {
      chrome.runtime.sendMessage({ type, payload }).catch(() => undefined);
    } catch {
      return;
    }
  }

  function deepActiveElement() {
    let element = document.activeElement;
    while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
    return element;
  }

  function isSecretField(element) {
    if (!(element instanceof HTMLInputElement)) return false;
    return element.type === "password" || /password|one-time-code|cc-number|cc-csc/.test(element.autocomplete ?? "");
  }

  function fieldSelection(element) {
    const isField =
      element instanceof HTMLTextAreaElement ||
      (element instanceof HTMLInputElement && (TEXT_INPUT_TYPES.has(element.type) || element.type === "password"));
    if (!isField) return null;
    const { selectionStart: start, selectionEnd: end } = element;
    return start != null && end != null && end > start ? element.value.slice(start, end) : null;
  }

  function currentSelection() {
    const element = deepActiveElement();
    const secretField = isSecretField(element);
    const inField = fieldSelection(element);
    if (inField != null) return { secretField, text: inField };
    return { secretField, text: String(globalThis.getSelection?.() ?? "") };
  }

  function flush() {
    const entry = pending;
    pending = null;
    if (!entry || entry.cancelled || entry.sent) return;
    if (entry.text.trim()) send({ text: entry.text, secretField: entry.secretField });
  }

  function onCopyStart() {
    pending = currentSelection();
    if (pending.secretField) {
      send({ text: pending.text, secretField: true });
      pending.sent = true;
    }
    setTimeout(flush, 0);
  }

  function onCopyEnd(event) {
    if (!pending) return;
    const written = event.clipboardData?.getData("text/plain");
    if (written) pending.text = written;
    else if (event.defaultPrevented) pending.cancelled = true;
  }

  for (const type of ["copy", "cut"]) {
    addEventListener(type, onCopyStart, true);
    addEventListener(type, onCopyEnd, false);
  }

  addEventListener("message", (event) => {
    if (event.source !== window || event.data?.source !== "clipr-page") return;
    const { text, image } = event.data;
    if (typeof text === "string" && text.trim()) send({ text });
    else if (typeof image === "string" && image.startsWith("data:image/")) send({ image });
  });

  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    if (message?.type !== "clipr:selection") return false;
    const selection = currentSelection();
    reply({ text: selection.text });
    return false;
  });
})();
