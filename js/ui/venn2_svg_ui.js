// vennclass/js/ui/venn2_svg_ui.js

const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";

const HIGHLIGHT_FILL = "rgba(96, 165, 250, 0.28)";
const HIGHLIGHT_STROKE = "rgba(96, 165, 250, 0.55)";
const HIGHLIGHT_STROKE_W = "2";

function createSvgElement(tagName) {
  return document.createElementNS(SVG_NS, tagName);
}

function setHref(imageEl, href) {
  imageEl.setAttribute("href", href);
  imageEl.setAttributeNS(XLINK_NS, "xlink:href", href);
}

function createLabel(text, x, y, opts = {}) {
  const t = createSvgElement("text");
  t.textContent = text;
  t.setAttribute("x", String(x));
  t.setAttribute("y", String(y));
  t.setAttribute("fill", opts.fill || "rgba(229, 231, 235, 0.9)");
  t.setAttribute("font-size", String(opts.size || 18));
  t.setAttribute("font-weight", String(opts.weight || 700));
  t.setAttribute(
    "font-family",
    "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif"
  );
  return t;
}

function maskRectWhite(viewBoxW, viewBoxH) {
  const r = createSvgElement("rect");
  r.setAttribute("x", "0");
  r.setAttribute("y", "0");
  r.setAttribute("width", String(viewBoxW));
  r.setAttribute("height", String(viewBoxH));
  r.setAttribute("fill", "white");
  return r;
}

function maskCircleBlack(cx, cy, r) {
  const c = createSvgElement("circle");
  c.setAttribute("cx", String(cx));
  c.setAttribute("cy", String(cy));
  c.setAttribute("r", String(r));
  c.setAttribute("fill", "black");
  return c;
}

export function buildVenn2SvgUi({ geometry }) {
  const svg = createSvgElement("svg");
  svg.setAttribute("viewBox", `0 0 ${geometry.viewBox.w} ${geometry.viewBox.h}`);
  svg.setAttribute("class", "vc-venn");
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    "Venn diagram with universe and sets A and B; draggable elements and region highlight"
  );

  const defs = createSvgElement("defs");

  // --- clip intersection: B clipped by A
  const clipInter = createSvgElement("clipPath");
  clipInter.setAttribute("id", "vc_clip_inter");
  const clipInterCircleA = createSvgElement("circle");
  clipInterCircleA.setAttribute("cx", String(geometry.A.cx));
  clipInterCircleA.setAttribute("cy", String(geometry.A.cy));
  clipInterCircleA.setAttribute("r", String(geometry.A.r));
  clipInter.appendChild(clipInterCircleA);

  // --- masks
  const maskAminusB = createSvgElement("mask");
  maskAminusB.setAttribute("id", "vc_mask_a_minus_b");
  maskAminusB.appendChild(maskRectWhite(geometry.viewBox.w, geometry.viewBox.h));
  maskAminusB.appendChild(maskCircleBlack(geometry.B.cx, geometry.B.cy, geometry.B.r));

  const maskBminusA = createSvgElement("mask");
  maskBminusA.setAttribute("id", "vc_mask_b_minus_a");
  maskBminusA.appendChild(maskRectWhite(geometry.viewBox.w, geometry.viewBox.h));
  maskBminusA.appendChild(maskCircleBlack(geometry.A.cx, geometry.A.cy, geometry.A.r));

  const maskAcomp = createSvgElement("mask");
  maskAcomp.setAttribute("id", "vc_mask_a_comp");
  maskAcomp.appendChild(maskRectWhite(geometry.viewBox.w, geometry.viewBox.h));
  maskAcomp.appendChild(maskCircleBlack(geometry.A.cx, geometry.A.cy, geometry.A.r));

  const maskBcomp = createSvgElement("mask");
  maskBcomp.setAttribute("id", "vc_mask_b_comp");
  maskBcomp.appendChild(maskRectWhite(geometry.viewBox.w, geometry.viewBox.h));
  maskBcomp.appendChild(maskCircleBlack(geometry.B.cx, geometry.B.cy, geometry.B.r));

  const maskUnionComp = createSvgElement("mask");
  maskUnionComp.setAttribute("id", "vc_mask_union_comp");
  maskUnionComp.appendChild(maskRectWhite(geometry.viewBox.w, geometry.viewBox.h));
  maskUnionComp.appendChild(maskCircleBlack(geometry.A.cx, geometry.A.cy, geometry.A.r));
  maskUnionComp.appendChild(maskCircleBlack(geometry.B.cx, geometry.B.cy, geometry.B.r));

  defs.append(clipInter, maskAminusB, maskBminusA, maskAcomp, maskBcomp, maskUnionComp);

  // --- layers
  const layerBase = createSvgElement("g");
  const layerHighlight = createSvgElement("g");
  const layerElements = createSvgElement("g");
  const layerUi = createSvgElement("g");

  // --- base shapes
  const uRect = createSvgElement("rect");
  uRect.setAttribute("x", String(geometry.universe.x));
  uRect.setAttribute("y", String(geometry.universe.y));
  uRect.setAttribute("width", String(geometry.universe.width));
  uRect.setAttribute("height", String(geometry.universe.height));
  uRect.setAttribute("rx", "14");
  uRect.setAttribute("fill", "rgba(15, 23, 42, 1)");
  uRect.setAttribute("stroke", "rgba(229, 231, 235, 0.35)");
  uRect.setAttribute("stroke-width", "2");

  const circleA = createSvgElement("circle");
  circleA.setAttribute("cx", String(geometry.A.cx));
  circleA.setAttribute("cy", String(geometry.A.cy));
  circleA.setAttribute("r", String(geometry.A.r));
  circleA.setAttribute("fill", "rgba(255, 255, 255, 0.06)");
  circleA.setAttribute("stroke", "rgba(229, 231, 235, 0.75)");
  circleA.setAttribute("stroke-width", "3");

  const circleB = createSvgElement("circle");
  circleB.setAttribute("cx", String(geometry.B.cx));
  circleB.setAttribute("cy", String(geometry.B.cy));
  circleB.setAttribute("r", String(geometry.B.r));
  circleB.setAttribute("fill", "rgba(255, 255, 255, 0.06)");
  circleB.setAttribute("stroke", "rgba(229, 231, 235, 0.75)");
  circleB.setAttribute("stroke-width", "3");

  layerBase.append(uRect, circleA, circleB);

  // --- labels / hint
  const labelUniv = createLabel("Univ", 36, 52);
  const labelA = createLabel("A", 270, 110);
  const labelB = createLabel("B", 530, 110);
  const hint = createLabel("Shift+Click: multi-seleccion de regiones. Arrastra elementos.", 40, 392, {
    fill: "rgba(229, 231, 235, 0.65)",
    size: 12,
    weight: 600,
  });

  layerUi.append(labelUniv, labelA, labelB, hint);

  // --- helpers for overlays
  function clearHighlight() {
    while (layerHighlight.firstChild) layerHighlight.removeChild(layerHighlight.firstChild);
  }

  function makeUniverseOverlay() {
    const r = createSvgElement("rect");
    r.setAttribute("x", String(geometry.universe.x));
    r.setAttribute("y", String(geometry.universe.y));
    r.setAttribute("width", String(geometry.universe.width));
    r.setAttribute("height", String(geometry.universe.height));
    r.setAttribute("rx", "14");
    r.setAttribute("fill", HIGHLIGHT_FILL);
    r.setAttribute("stroke", HIGHLIGHT_STROKE);
    r.setAttribute("stroke-width", HIGHLIGHT_STROKE_W);
    return r;
  }

  function makeCircleOverlay(which) {
    const geom = which === "A" ? geometry.A : geometry.B;
    const c = createSvgElement("circle");
    c.setAttribute("cx", String(geom.cx));
    c.setAttribute("cy", String(geom.cy));
    c.setAttribute("r", String(geom.r));
    c.setAttribute("fill", HIGHLIGHT_FILL);
    c.setAttribute("stroke", HIGHLIGHT_STROKE);
    c.setAttribute("stroke-width", HIGHLIGHT_STROKE_W);
    return c;
  }

  function overlayInter() {
    const inter = makeCircleOverlay("B");
    inter.setAttribute("clip-path", "url(#vc_clip_inter)");
    return inter;
  }

  function overlayAonly() {
    const aMinus = makeCircleOverlay("A");
    aMinus.setAttribute("mask", "url(#vc_mask_a_minus_b)");
    return aMinus;
  }

  function overlayBonly() {
    const bMinus = makeCircleOverlay("B");
    bMinus.setAttribute("mask", "url(#vc_mask_b_minus_a)");
    return bMinus;
  }

  function overlayUonly() {
    const u = makeUniverseOverlay();
    u.setAttribute("mask", "url(#vc_mask_union_comp)");
    return u;
  }

  // --- element node helpers
  function positionElementNode(node, e) {
    node.setAttribute("x", String(e.x));
    node.setAttribute("y", String(e.y));
    node.setAttribute("width", String(e.size));
    node.setAttribute("height", String(e.size));
  }

  function createImageNode(e) {
    const img = createSvgElement("image");
    img.setAttribute("data-id", e.id);
    img.setAttribute("cursor", "grab");
    img.setAttribute("style", "touch-action: none;");
    setHref(img, e.href);
    positionElementNode(img, e);
    return img;
  }

  // --- coordinate helper
  function getSvgPoint(clientX, clientY) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;

    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };

    const inv = ctm.inverse();
    const sp = pt.matrixTransform(inv);
    return { x: sp.x, y: sp.y };
  }

  // Build
  svg.appendChild(defs);
  svg.append(layerBase, layerHighlight, layerElements, layerUi);

  return {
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
  };
}
