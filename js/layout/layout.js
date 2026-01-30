// vennclass/js/layout/layout.js

import { el, clear } from "../utils/dom_util.js";

export function renderLayout(root) {
  clear(root);

  const header = el("header", { className: "vc-header" });
  const headerInner = el("div", { className: "vc-container" });

  const title = el("div", { className: "vc-title", text: "VennClass (MVP)" });
  const sub = el("div", {
    className: "vc-subtitle",
    text: "Prototipo: diagrama de Venn 2 conjuntos en SVG.",
  });

  headerInner.append(title, sub);
  header.appendChild(headerInner);

  const main = el("main", { className: "vc-main" });
  const mainInner = el("div", { className: "vc-container" });
  const mainCard = el("section", { className: "vc-card" });

  mainInner.appendChild(mainCard);
  main.appendChild(mainInner);

  const footer = el("footer", { className: "vc-footer" });
  const footerInner = el("div", { className: "vc-container" });
  footerInner.appendChild(
    el("div", { className: "vc-subtitle", text: "Only: HTML/CSS/JS. SVG." })
  );
  footer.appendChild(footerInner);

  root.append(header, main, footer);

  return { header, main: mainCard, footer };
}
