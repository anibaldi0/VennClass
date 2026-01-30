// vennclass/js/ui/keyboard_ui.js

import { el } from "../utils/dom_util.js";

const SYM_UNION = "\u222A"; // ∪
const SYM_INTER = "\u2229"; // ∩
const SYM_EMPTY = "\u2205"; // ∅
const SYM_COMP = "\u1D9C";  // ᶜ

function insertAtCursor(inputEl, text) {
  const start =
    typeof inputEl.selectionStart === "number" ? inputEl.selectionStart : inputEl.value.length;
  const end =
    typeof inputEl.selectionEnd === "number" ? inputEl.selectionEnd : inputEl.value.length;

  const v = inputEl.value;
  inputEl.value = v.slice(0, start) + text + v.slice(end);

  const newPos = start + text.length;
  inputEl.setSelectionRange(newPos, newPos);
  inputEl.focus();
}

function createOverlayRoot() {
  const existing = document.getElementById("vc_modalOverlay");
  if (existing) existing.remove();

  const overlay = el("div", { className: "vc-modalOverlay" });
  overlay.id = "vc_modalOverlay";
  return overlay;
}

export function mountFormulaKeyboardModal({
  triggerBtn,
  inputEl,
  onApply,
  helpText = "ASCII-only en el input. U = union. n = interseccion. c = complemento. Univ = Universal.",
}) {
  const overlay = createOverlayRoot();
  const modal = el("div", { className: "vc-modal" });

  const header = el("div", { className: "vc-modalHeader" });
  const title = el("div", { className: "vc-title", text: "Teclado de simbolos" });
  const closeBtn = el("button", { className: "vc-btn", text: "Cerrar" });
  closeBtn.type = "button";
  header.append(title, closeBtn);

  const help = el("div", { className: "vc-subtitle", text: helpText });

  const grid = el("div", { className: "vc-kbGrid" });

  function addKey(label, insertText, titleText) {
    const b = el("button", { className: "vc-kbKey", text: label });
    b.type = "button";
    if (titleText) b.title = titleText;
    b.addEventListener("click", () => insertAtCursor(inputEl, insertText));
    grid.appendChild(b);
  }

  // Sets / constants
  addKey("A", "A", "Conjunto A");
  addKey("B", "B", "Conjunto B");
  addKey("Univ", "Univ", "Universal (todo dentro del rectangulo)");
  addKey(SYM_EMPTY, "EMPTY", "Vacio (ASCII: EMPTY)");

  // Operators (DISPLAY unicode, INSERT ascii)
  addKey(SYM_UNION, " U ", "Union (ASCII: U)");
  addKey(SYM_INTER, " n ", "Interseccion (ASCII: n)");
  addKey("\\", " \\ ", "Diferencia (ASCII: \\)");
  addKey("( )", "()", "Parentesis");
  addKey(SYM_COMP, "c", "Complemento (ASCII postfix: c)");

  // ASCII templates (recommended)
  addKey("AUB", "AUB", "Union ASCII (AUB)");
  addKey("A n B", "A n B", "Interseccion ASCII");
  addKey("A\\B", "A\\B", "Diferencia ASCII");
  addKey("B\\A", "B\\A", "Diferencia ASCII");
  addKey("Ac", "Ac", "Complemento de A");
  addKey("Bc", "Bc", "Complemento de B");
  addKey("(AUB)c", "(AUB)c", "Complemento de union");

  const footer = el("div", { className: "vc-modalFooter" });
  const applyBtn = el("button", { className: "vc-btn", text: "Aplicar formula" });
  applyBtn.type = "button";
  footer.appendChild(applyBtn);

  modal.append(header, help, grid, footer);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  function openModal() {
    overlay.classList.add("vc-modalOpen");
    inputEl.focus();
  }

  function closeModal() {
    overlay.classList.remove("vc-modalOpen");
    inputEl.focus();
  }

  function onOverlayPointerDown(ev) {
    if (ev.target === overlay) closeModal();
  }

  function onDocKeyDown(ev) {
    if (ev.key === "Escape" && overlay.classList.contains("vc-modalOpen")) closeModal();
  }

  triggerBtn.addEventListener("click", openModal);
  closeBtn.addEventListener("click", closeModal);
  applyBtn.addEventListener("click", () => {
    closeModal();
    onApply();
  });

  overlay.addEventListener("pointerdown", onOverlayPointerDown);
  document.addEventListener("keydown", onDocKeyDown);

  return function destroy() {
    triggerBtn.removeEventListener("click", openModal);
    closeBtn.removeEventListener("click", closeModal);
    applyBtn.removeEventListener("click", onApply);
    overlay.removeEventListener("pointerdown", onOverlayPointerDown);
    document.removeEventListener("keydown", onDocKeyDown);
    overlay.remove();
  };
}
