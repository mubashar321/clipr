import { hasMod } from "../ui/dom.js";

function caretAtEnd(input) {
  return input.selectionStart === input.value.length && input.selectionEnd === input.value.length;
}

export function bindKeyboard(controller) {
  const { search } = controller;

  function previewKeys(event) {
    if (event.key === "Escape" || event.key === "ArrowLeft" || event.key === "Backspace") {
      event.preventDefault();
      controller.closePreview();
      return true;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      controller.copySelected({ keepOpen: event.shiftKey });
      return true;
    }
    return false;
  }

  function modifierKeys(event) {
    if (!hasMod(event)) return false;
    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault();
      controller.copyAt(Number(event.key) - 1, { keepOpen: event.shiftKey });
      return true;
    }
    if (event.key.toLowerCase() === "p") {
      event.preventDefault();
      controller.pinSelected();
      return true;
    }
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      controller.deleteSelected();
      return true;
    }
    if (event.key.toLowerCase() === "k" || event.key.toLowerCase() === "f") {
      event.preventDefault();
      search.focus();
      search.select();
      return true;
    }
    return false;
  }

  function listKeys(event) {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        controller.move(event.key === "ArrowDown" ? 1 : -1);
        return true;
      case "PageDown":
      case "PageUp":
        event.preventDefault();
        controller.move(event.key === "PageDown" ? 6 : -6);
        return true;
      case "Enter":
        event.preventDefault();
        controller.copySelected({ keepOpen: event.shiftKey });
        return true;
      case "ArrowRight":
        if (document.activeElement === search && !caretAtEnd(search)) return false;
        event.preventDefault();
        controller.openPreview();
        return true;
      case "Delete":
        if (document.activeElement === search && search.value) return false;
        event.preventDefault();
        controller.deleteSelected();
        return true;
      case "Escape":
        event.preventDefault();
        if (search.value) controller.clearSearch();
        else window.close();
        return true;
      default:
        return false;
    }
  }

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.isComposing || controller.menuOpen()) return;
    if (controller.previewOpen() && previewKeys(event)) return;
    if (modifierKeys(event)) return;
    if (event.target instanceof HTMLButtonElement && (event.key === "Enter" || event.key === " ")) return;
    if (listKeys(event)) return;
    if (event.key === "/" && document.activeElement !== search) {
      event.preventDefault();
      search.focus();
      return;
    }
    if (event.key.length === 1 && !event.altKey && !hasMod(event) && document.activeElement !== search) search.focus();
  });
}
