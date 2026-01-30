// vennclass/js/app_js.js

import { renderLayout } from "./layout/layout.js";
import { renderVenn2 } from "./ui/venn_ui.js";

function main() {
  const root = document.getElementById("app");
  if (!root) return;

  const refs = renderLayout(root);

  // MVP: diagrama Venn 2 conjuntos (solo SVG, sin logica)
  renderVenn2(refs.main);
}

main();
