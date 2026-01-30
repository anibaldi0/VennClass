// vennclass/js/ui/venn2_toolbar_ui.js

import { el } from "../utils/dom_util.js";

// Display-only symbols (no unicode literals in file)
const SYM_UNION = "\u222A"; // ∪
const SYM_INTER = "\u2229"; // ∩
const SYM_EMPTY = "\u2205"; // ∅
const SYM_COMP = "\u1D9C";  // ᶜ

export function buildVenn2ToolbarUi({ operations }) {
  const uiBar = el("div", { className: "vc-toolbar" });

  const formulaRow = el("div", { className: "vc-formulaRow" });
  const formulaLabel = el("div", { className: "vc-subtitle", text: "Formula (MVP):" });

  const formulaInput = el("input");
  formulaInput.className = "vc-input";
  formulaInput.type = "text";
  formulaInput.placeholder =
    "Ej ASCII: AUB, A n B, A\\B, Ac, (AUB)c, Univ, EMPTY (U=union, n=inter)";
  formulaInput.autocomplete = "off";
  formulaInput.spellcheck = false;

  const applyBtn = el("button", { className: "vc-btn", text: "Aplicar" });
  applyBtn.type = "button";

  // display keyboard icon via escape (avoid literal)
  const kbBtn = el("button", { className: "vc-btn", text: "\u2328" }); // ⌨
  kbBtn.type = "button";
  kbBtn.title = "Abrir teclado de simbolos (inserta ASCII)";

  formulaRow.append(formulaLabel, formulaInput, applyBtn, kbBtn);

  const formulaMsg = el("div", { className: "vc-subtitle" });
  formulaMsg.textContent =
    "Click selecciona 1 region. Shift+Click agrega/quita regiones. ASCII: U=union, n=interseccion, c=complemento. Univ=Universal.";

  uiBar.append(formulaRow, formulaMsg);

  const uiBarTitle = el("div", { className: "vc-subtitle", text: "Operacion:" });
  uiBar.appendChild(uiBarTitle);

  const buttonsWrap = el("div", { className: "vc-toolbarButtons" });
  const opButtons = new Map();

  for (const op of operations) {
    // If your operations labels still contain unicode literals somewhere else,
    // you can keep them, but here we support "pretty label" fallback:
    // if op.prettyLabel exists, use it.
    const label = typeof op.prettyLabel === "string" ? op.prettyLabel : op.label;
    const btn = el("button", { className: "vc-btn", text: label });
    btn.type = "button";
    opButtons.set(op.id, btn);
    buttonsWrap.appendChild(btn);
  }

  uiBar.appendChild(buttonsWrap);

  function setButtonsActive(opId) {
    for (const [id, btn] of opButtons.entries()) {
      if (id === opId) btn.classList.add("vc-btnActive");
      else btn.classList.remove("vc-btnActive");
    }
  }

  function clearButtonsActive() {
    for (const [, btn] of opButtons.entries()) btn.classList.remove("vc-btnActive");
  }

  // Expose symbols in case you want to build dynamic UI later (optional)
  return {
    uiBar,
    formulaInput,
    applyBtn,
    kbBtn,
    formulaMsg,
    opButtons,
    setButtonsActive,
    clearButtonsActive,
    symbols: { SYM_UNION, SYM_INTER, SYM_EMPTY, SYM_COMP },
  };
}
