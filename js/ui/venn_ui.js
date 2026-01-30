// vennclass/js/ui/venn_ui.js

import { clear, el } from "../utils/dom_util.js";
import { clamp, getMembership2, membershipLabel2 } from "../logica/conjuntos_logica.js";
import { getFormulaTextForOperation2, getRegionsFromFormula2 } from "../math/formulas_math.js";
import { mountFormulaKeyboardModal } from "./keyboard_ui.js";
import { buildVenn2ToolbarUi } from "./venn2_toolbar_ui.js";
import { buildVenn2SvgUi } from "./venn2_svg_ui.js";

const GEOMETRY_2 = {
  viewBox: { w: 800, h: 420 },
  universe: { x: 20, y: 20, width: 760, height: 380 },
  A: { cx: 340, cy: 220, r: 140 },
  B: { cx: 460, cy: 220, r: 140 },
};

const REGION = {
  A_ONLY: "A_ONLY", // A \ B
  INTER: "INTER",   // A n B
  B_ONLY: "B_ONLY", // B \ A
  U_ONLY: "U_ONLY", // (AUB)c
};

// Display-only symbols (avoid unicode literals)
const SYM_UNION = "\u222A"; // ∪
const SYM_INTER = "\u2229"; // ∩
const SYM_EMPTY = "\u2205"; // ∅
const SYM_COMP = "\u1D9C";  // ᶜ

function svgDataUri(svgText) {
  const encoded = encodeURIComponent(svgText).replace(/'/g, "%27").replace(/"/g, "%22");
  return `data:image/svg+xml,${encoded}`;
}

const ICONS = [
  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">
    <rect width="64" height="64" rx="12" fill="#60a5fa"/><text x="50%" y="55%" text-anchor="middle" font-size="30" font-family="Arial" fill="#0b0f17">1</text>
  </svg>`),
  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">
    <circle cx="32" cy="32" r="30" fill="#34d399"/><text x="50%" y="55%" text-anchor="middle" font-size="30" font-family="Arial" fill="#0b0f17">2</text>
  </svg>`),
  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">
    <polygon points="32,4 40,24 62,24 44,38 52,60 32,46 12,60 20,38 2,24 24,24" fill="#fbbf24"/>
    <text x="50%" y="58%" text-anchor="middle" font-size="26" font-family="Arial" fill="#0b0f17">3</text>
  </svg>`),
  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">
    <rect x="8" y="8" width="48" height="48" rx="10" fill="#f87171"/>
    <text x="50%" y="55%" text-anchor="middle" font-size="30" font-family="Arial" fill="#0b0f17">4</text>
  </svg>`),
];

// Keep operation IDs stable; show "prettyLabel" via escapes
const OPERATIONS = [
  { id: "NONE", label: "Nada" },
  { id: "A", label: "A" },
  { id: "B", label: "B" },
  { id: "A_INTER_B", label: "A n B", prettyLabel: `A ${SYM_INTER} B` },
  { id: "A_UNION_B", label: "AUB", prettyLabel: `A ${SYM_UNION} B` },
  { id: "A_MINUS_B", label: "A \\ B" },
  { id: "B_MINUS_A", label: "B \\ A" },
  { id: "A_COMP", label: "Ac", prettyLabel: `A${SYM_COMP}` },
  { id: "B_COMP", label: "Bc", prettyLabel: `B${SYM_COMP}` },
  { id: "UNION_COMP", label: "(AUB)c", prettyLabel: `(A ${SYM_UNION} B)${SYM_COMP}` },
  { id: "UNIV", label: "Univ" },
];

function getRegionFromClickPoint2(px, py) {
  const m = getMembership2(px, py, GEOMETRY_2);
  if (!m.inU) return null;
  if (m.inA && m.inB) return REGION.INTER;
  if (m.inA && !m.inB) return REGION.A_ONLY;
  if (!m.inA && m.inB) return REGION.B_ONLY;
  return REGION.U_ONLY;
}

function sortedRegionKey(regionsSet) {
  return Array.from(regionsSet).sort().join("|");
}

function operationIdFromRegions(regionsSet) {
  const key = sortedRegionKey(regionsSet);

  if (key === REGION.INTER) return "A_INTER_B";
  if (key === REGION.A_ONLY) return "A_MINUS_B";
  if (key === REGION.B_ONLY) return "B_MINUS_A";
  if (key === REGION.U_ONLY) return "UNION_COMP";

  if (key === [REGION.A_ONLY, REGION.INTER].sort().join("|")) return "A";
  if (key === [REGION.B_ONLY, REGION.INTER].sort().join("|")) return "B";
  if (key === [REGION.A_ONLY, REGION.INTER, REGION.B_ONLY].sort().join("|")) return "A_UNION_B";

  if (key === [REGION.B_ONLY, REGION.U_ONLY].sort().join("|")) return "A_COMP";
  if (key === [REGION.A_ONLY, REGION.U_ONLY].sort().join("|")) return "B_COMP";

  if (key === [REGION.A_ONLY, REGION.INTER, REGION.B_ONLY, REGION.U_ONLY].sort().join("|"))
    return "UNIV";

  return "CUSTOM";
}

// IMPORTANT: ASCII-only output
function formulaTextFromRegions(regionsSet) {
  if (regionsSet.size === 0) return "EMPTY";

  const hasAonly = regionsSet.has(REGION.A_ONLY);
  const hasInter = regionsSet.has(REGION.INTER);
  const hasBonly = regionsSet.has(REGION.B_ONLY);
  const hasUonly = regionsSet.has(REGION.U_ONLY);

  if (hasAonly && hasInter && hasBonly && hasUonly) return "Univ";
  if (hasAonly && hasInter && hasBonly && !hasUonly) return "AUB";
  if (hasAonly && hasInter && !hasBonly && !hasUonly) return "A";
  if (!hasAonly && hasInter && hasBonly && !hasUonly) return "B";
  if (!hasAonly && !hasInter && hasBonly && hasUonly) return "Ac";
  if (hasAonly && !hasInter && !hasBonly && hasUonly) return "Bc";

  // Single-region atoms
  if (regionsSet.size === 1) {
    if (hasAonly) return "A\\B";
    if (hasInter) return "A n B";
    if (hasBonly) return "B\\A";
    if (hasUonly) return "(AUB)c";
  }

  // Custom: explicit union of atoms (ASCII operator U)
  const parts = [];
  if (hasAonly) parts.push("(A\\B)");
  if (hasInter) parts.push("(A n B)");
  if (hasBonly) parts.push("(B\\A)");
  if (hasUonly) parts.push("((AUB)c)");
  return parts.join(" U ");
}

export function renderVenn2(container) {
  clear(container);

  // --- UI: Toolbar
  const toolbar = buildVenn2ToolbarUi({ operations: OPERATIONS });
  const {
    uiBar,
    formulaInput,
    applyBtn,
    kbBtn,
    formulaMsg,
    opButtons,
    setButtonsActive,
    clearButtonsActive,
  } = toolbar;

  // --- UI: SVG
  const vennSvg = buildVenn2SvgUi({ geometry: GEOMETRY_2 });
  const {
    svg,
    layerHighlight,
    layerElements,
    clearHighlight,
    overlayInter,
    overlayAonly,
    overlayBonly,
    overlayUonly,
    makeCircleOverlay,
    makeUniverseOverlay,
    positionElementNode,
    createImageNode,
    getSvgPoint,
  } = vennSvg;

  // --- Elements state
  const elements = [
    { id: "e1", href: ICONS[0], x: 80, y: 90, size: 44, membership: null },
    { id: "e2", href: ICONS[1], x: 140, y: 90, size: 44, membership: null },
    { id: "e3", href: ICONS[2], x: 80, y: 150, size: 44, membership: null },
    { id: "e4", href: ICONS[3], x: 140, y: 150, size: 44, membership: null },
  ];

  let selectedOperationId = "NONE";
  let drag = null;
  const selectedRegions = new Set();

  // Results panel
  const resultsBox = el("div", { className: "vc-card" });

  // --- Wiring: operation buttons
  for (const [opId, btn] of opButtons.entries()) {
    btn.addEventListener("click", () => setSelectedOperation(opId));
  }

  function setSelectedOperation(opId) {
    selectedOperationId = opId;

    selectedRegions.clear();
    switch (opId) {
      case "A_MINUS_B":
        selectedRegions.add(REGION.A_ONLY);
        break;
      case "A_INTER_B":
        selectedRegions.add(REGION.INTER);
        break;
      case "B_MINUS_A":
        selectedRegions.add(REGION.B_ONLY);
        break;
      case "UNION_COMP":
        selectedRegions.add(REGION.U_ONLY);
        break;
      case "A":
        selectedRegions.add(REGION.A_ONLY);
        selectedRegions.add(REGION.INTER);
        break;
      case "B":
        selectedRegions.add(REGION.B_ONLY);
        selectedRegions.add(REGION.INTER);
        break;
      case "A_UNION_B":
        selectedRegions.add(REGION.A_ONLY);
        selectedRegions.add(REGION.INTER);
        selectedRegions.add(REGION.B_ONLY);
        break;
      case "A_COMP":
        selectedRegions.add(REGION.B_ONLY);
        selectedRegions.add(REGION.U_ONLY);
        break;
      case "B_COMP":
        selectedRegions.add(REGION.A_ONLY);
        selectedRegions.add(REGION.U_ONLY);
        break;
      case "UNIV":
        selectedRegions.add(REGION.A_ONLY);
        selectedRegions.add(REGION.INTER);
        selectedRegions.add(REGION.B_ONLY);
        selectedRegions.add(REGION.U_ONLY);
        break;
      default:
        break;
    }

    // ASCII in input always
    if (opId === "CUSTOM" || opId === "UNIV") formulaInput.value = formulaTextFromRegions(selectedRegions);
    else formulaInput.value = getFormulaTextForOperation2(opId);

    if (opId === "CUSTOM") clearButtonsActive();
    else setButtonsActive(opId);

    renderHighlight();
    renderResults();
  }

  function setSelectionFromRegions() {
    if (selectedRegions.size === 0) {
      selectedOperationId = "NONE";
      formulaInput.value = "EMPTY";
      setButtonsActive("NONE");
      renderHighlight();
      renderResults();
      return;
    }

    const opId = operationIdFromRegions(selectedRegions);
    selectedOperationId = opId;

    if (opId !== "CUSTOM") setButtonsActive(opId);
    else clearButtonsActive();

    formulaInput.value = formulaTextFromRegions(selectedRegions);

    renderHighlight();
    renderResults();
  }

  function applyFormulaFromInput() {
    const raw = formulaInput.value;

    // NEW: parse expression -> regions
    const regions = getRegionsFromFormula2(raw);
    if (!regions) {
      formulaMsg.textContent =
        "Formula no soportada. ASCII: U, n, \\, c, (), A, B, Univ, EMPTY, AUB, (AUB)c.";
      return;
    }

    formulaMsg.textContent =
      "OK. Tip: Shift+Click agrega/quita regiones. Input ASCII-only (aunque pegues simbolos).";

    selectedRegions.clear();
    for (const r of regions) selectedRegions.add(r);

    setSelectionFromRegions();
  }

  applyBtn.addEventListener("click", applyFormulaFromInput);
  formulaInput.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") applyFormulaFromInput();
  });

  // Keyboard modal (shows symbols, inserts ASCII)
  mountFormulaKeyboardModal({
    triggerBtn: kbBtn,
    inputEl: formulaInput,
    onApply: applyFormulaFromInput,
    helpText: "Input ASCII-only. U=union, n=interseccion, c=complemento. Univ=Universal. EMPTY=vacio.",
  });

  // Click selects regions (Shift toggles)
  svg.addEventListener("pointerdown", (ev) => {
    const t = ev.target;
    if (t && t.tagName && String(t.tagName).toLowerCase() === "image") return;
    if (ev.button !== 0) return;

    const pt = getSvgPoint(ev.clientX, ev.clientY);
    const region = getRegionFromClickPoint2(pt.x, pt.y);
    if (!region) return;

    if (!ev.shiftKey) {
      selectedRegions.clear();
      selectedRegions.add(region);
    } else {
      if (selectedRegions.has(region)) selectedRegions.delete(region);
      else selectedRegions.add(region);
    }

    setSelectionFromRegions();
  });

  function updateMembershipForElement(e) {
    const cx = e.x + e.size / 2;
    const cy = e.y + e.size / 2;
    e.membership = getMembership2(cx, cy, GEOMETRY_2);
  }

  function elementMatchesCurrentSelection(e) {
    const m = e.membership;
    if (!m || !m.inU) return false;

    const inA = !!m.inA;
    const inB = !!m.inB;

    if (selectedOperationId === "CUSTOM" || selectedOperationId === "UNIV") {
      const inAonly = inA && !inB;
      const inBonly = inB && !inA;
      const inInter = inA && inB;
      const inUonly = !inA && !inB;

      if (inAonly && selectedRegions.has(REGION.A_ONLY)) return true;
      if (inBonly && selectedRegions.has(REGION.B_ONLY)) return true;
      if (inInter && selectedRegions.has(REGION.INTER)) return true;
      if (inUonly && selectedRegions.has(REGION.U_ONLY)) return true;
      return false;
    }

    switch (selectedOperationId) {
      case "NONE":
        return false;
      case "A":
        return inA;
      case "B":
        return inB;
      case "A_INTER_B":
        return inA && inB;
      case "A_UNION_B":
        return inA || inB;
      case "A_MINUS_B":
        return inA && !inB;
      case "B_MINUS_A":
        return inB && !inA;
      case "A_COMP":
        return !inA;
      case "B_COMP":
        return !inB;
      case "UNION_COMP":
        return !inA && !inB;
      case "UNIV":
        return true;
      default:
        return false;
    }
  }

  function renderResults() {
    resultsBox.innerHTML = "";

    const title = el("div", { className: "vc-title", text: "Resultados (MVP)" });

    const opLabel =
      OPERATIONS.find((o) => o.id === selectedOperationId)?.label || selectedOperationId;

    const formulaText =
      selectedOperationId === "CUSTOM" || selectedOperationId === "UNIV"
        ? formulaTextFromRegions(selectedRegions)
        : getFormulaTextForOperation2(selectedOperationId);

    const sub = el("div", { className: "vc-subtitle", text: `Operacion seleccionada: ${opLabel}` });
    const formulaLine = el("div", { className: "vc-subtitle", text: `Formula: ${formulaText}` });

    const membershipLine = el("div", { className: "vc-subtitle" });
    membershipLine.textContent = elements
      .slice()
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((e) => `${e.id}: ${membershipLabel2(e.membership)}`)
      .join(" | ");

    const matches = elements.filter((e) => elementMatchesCurrentSelection(e)).map((e) => e.id);
    const matchesLine = el("div", { className: "vc-subtitle" });
    matchesLine.textContent =
      selectedOperationId === "NONE"
        ? "Elementos en el resultado: (ninguno)"
        : `Elementos en el resultado: ${matches.length ? matches.join(", ") : "(ninguno)"}`;

    resultsBox.append(title, sub, formulaLine, membershipLine, matchesLine);
  }

  function renderHighlight() {
    clearHighlight();

    if (selectedOperationId === "CUSTOM" || selectedOperationId === "UNIV") {
      if (selectedRegions.has(REGION.U_ONLY)) layerHighlight.appendChild(overlayUonly());
      if (selectedRegions.has(REGION.A_ONLY)) layerHighlight.appendChild(overlayAonly());
      if (selectedRegions.has(REGION.INTER)) layerHighlight.appendChild(overlayInter());
      if (selectedRegions.has(REGION.B_ONLY)) layerHighlight.appendChild(overlayBonly());
      return;
    }

    switch (selectedOperationId) {
      case "NONE":
        return;
      case "A":
        layerHighlight.appendChild(makeCircleOverlay("A"));
        return;
      case "B":
        layerHighlight.appendChild(makeCircleOverlay("B"));
        return;
      case "A_INTER_B":
        layerHighlight.appendChild(overlayInter());
        return;
      case "A_UNION_B":
        layerHighlight.append(makeCircleOverlay("A"), makeCircleOverlay("B"));
        return;
      case "A_MINUS_B":
        layerHighlight.appendChild(overlayAonly());
        return;
      case "B_MINUS_A":
        layerHighlight.appendChild(overlayBonly());
        return;
      case "A_COMP": {
        const u = makeUniverseOverlay();
        u.setAttribute("mask", "url(#vc_mask_a_comp)");
        layerHighlight.appendChild(u);
        return;
      }
      case "B_COMP": {
        const u = makeUniverseOverlay();
        u.setAttribute("mask", "url(#vc_mask_b_comp)");
        layerHighlight.appendChild(u);
        return;
      }
      case "UNION_COMP":
        layerHighlight.appendChild(overlayUonly());
        return;
      case "UNIV":
        layerHighlight.appendChild(makeUniverseOverlay());
        return;
      default:
        return;
    }
  }

  // Drag and drop
  function createDraggableElement(e) {
    const img = createImageNode(e);

    img.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      img.setPointerCapture(ev.pointerId);

      const pt = getSvgPoint(ev.clientX, ev.clientY);
      drag = {
        id: e.id,
        pointerId: ev.pointerId,
        offsetX: pt.x - e.x,
        offsetY: pt.y - e.y,
      };

      img.setAttribute("cursor", "grabbing");
      layerElements.appendChild(img);
    });

    img.addEventListener("pointermove", (ev) => {
      if (!drag || drag.id !== e.id) return;
      if (ev.pointerId !== drag.pointerId) return;

      const pt = getSvgPoint(ev.clientX, ev.clientY);

      const minX = GEOMETRY_2.universe.x;
      const minY = GEOMETRY_2.universe.y;
      const maxX = GEOMETRY_2.universe.x + GEOMETRY_2.universe.width - e.size;
      const maxY = GEOMETRY_2.universe.y + GEOMETRY_2.universe.height - e.size;

      e.x = clamp(pt.x - drag.offsetX, minX, maxX);
      e.y = clamp(pt.y - drag.offsetY, minY, maxY);

      positionElementNode(img, e);
    });

    img.addEventListener("pointerup", (ev) => {
      if (!drag || drag.id !== e.id) return;
      if (ev.pointerId !== drag.pointerId) return;

      drag = null;
      img.setAttribute("cursor", "grab");

      updateMembershipForElement(e);
      renderResults();
    });

    img.addEventListener("pointercancel", (ev) => {
      if (!drag || drag.id !== e.id) return;
      if (ev.pointerId !== drag.pointerId) return;
      drag = null;
      img.setAttribute("cursor", "grab");
    });

    return img;
  }

  for (const e of elements) {
    updateMembershipForElement(e);
    layerElements.appendChild(createDraggableElement(e));
  }

  // Initial state
  setSelectedOperation("A_INTER_B");

  // Mount
  container.append(uiBar, svg, resultsBox);

  // Ensure render
  renderHighlight();
  renderResults();
}
