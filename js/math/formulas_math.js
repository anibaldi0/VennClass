// vennclass/js/math/formulas_math.js
// ASCII-only internal formulas, but we can DISPLAY Unicode symbols elsewhere.
// This module parses ASCII expressions and can also normalize Unicode input into ASCII.

// Public: UI -> text (display-friendly labels; kept ASCII-only here by using escapes elsewhere)
export function getFormulaTextForOperation2(operationId) {
  switch (operationId) {
    case "NONE":
      return "EMPTY";
    case "A":
      return "A";
    case "B":
      return "B";
    case "A_INTER_B":
      return "A n B";
    case "A_UNION_B":
      return "AUB";
    case "A_MINUS_B":
      return "A\\B";
    case "B_MINUS_A":
      return "B\\A";
    case "A_COMP":
      return "Ac";
    case "B_COMP":
      return "Bc";
    case "UNION_COMP":
      return "(AUB)c";
    case "UNIV":
      return "Univ";
    default:
      return "?";
  }
}

/**
 * Legacy: text -> operationId (only predefined ones).
 * Kept for compatibility with button-driven UX.
 */
export function getOperationIdFromFormula2(rawFormulaText) {
  const n = normalizeToAsciiFormula2(rawFormulaText);
  if (!n) return null;

  const map = new Map([
    ["A", "A"],
    ["B", "B"],
    ["EMPTY", "NONE"],
    ["A_INTER_B", "A_INTER_B"],
    ["A_UNION_B", "A_UNION_B"],
    ["A_MINUS_B", "A_MINUS_B"],
    ["B_MINUS_A", "B_MINUS_A"],
    ["A_COMP", "A_COMP"],
    ["B_COMP", "B_COMP"],
    ["UNION_COMP", "UNION_COMP"],
    ["UNIV", "UNIV"],
  ]);

  // Recognize predefined formula strings (canonicalized)
  if (n === "A") return "A";
  if (n === "B") return "B";
  if (n === "EMPTY") return "NONE";
  if (n === "UNIV") return "UNIV";
  if (n === "A\\B") return "A_MINUS_B";
  if (n === "B\\A") return "B_MINUS_A";
  if (n === "A n B" || n === "B n A") return "A_INTER_B";
  if (n === "AUB" || n === "BUA") return "A_UNION_B";
  if (n === "Ac") return "A_COMP";
  if (n === "Bc") return "B_COMP";
  if (n === "(AUB)c" || n === "(BUA)c") return "UNION_COMP";

  // Also accept operation-key aliases (internal)
  return map.get(n) || null;
}

/**
 * NEW: Parse an expression and return which of the 4 atoms are selected:
 * - A_ONLY:   A && !B
 * - INTER:    A && B
 * - B_ONLY:   !A && B
 * - U_ONLY:   !A && !B  (inside Univ)
 *
 * Returns a Set of region keys (strings) OR null if parse fails.
 */
export function getRegionsFromFormula2(rawFormulaText) {
  const ascii = normalizeToAsciiFormula2(rawFormulaText);
  if (!ascii) return null;

  // Special-case EMPTY and UNIV quickly
  if (ascii === "EMPTY") return new Set(); // no regions
  if (ascii === "Univ") return new Set(["A_ONLY", "INTER", "B_ONLY", "U_ONLY"]);

  let ast;
  try {
    ast = parseExpression2(ascii);
  } catch {
    return null;
  }
  if (!ast) return null;

  // Evaluate the boolean expression on the 4 atoms
  const regions = new Set();

  // (A, B) truth assignments per atom
  const atoms = [
    { key: "A_ONLY", inA: true, inB: false },
    { key: "INTER", inA: true, inB: true },
    { key: "B_ONLY", inA: false, inB: true },
    { key: "U_ONLY", inA: false, inB: false },
  ];

  for (const a of atoms) {
    const ok = evalAst2(ast, a.inA, a.inB);
    if (ok) regions.add(a.key);
  }

  return regions;
}

/* ---------------- Normalization (Unicode -> ASCII) ---------------- */

function normalizeToAsciiFormula2(raw) {
  if (typeof raw !== "string") return "";
  let s = raw.trim();
  if (!s) return "";

  // Collapse whitespace
  s = s.replace(/\s+/g, " ");

  // Normalize common Unicode symbols into ASCII tokens:
  // union: ∪ (U+222A)
  s = s.replace(/\u222A/g, " U ");
  // intersection: ∩ (U+2229)
  s = s.replace(/\u2229/g, " n ");
  // empty set: ∅ (U+2205)
  s = s.replace(/\u2205/g, "EMPTY");
  // complement: ᶜ (U+1D9C) and superscript c variants: treat as 'c'
  s = s.replace(/\u1D9C/g, "c");
  // also accept ^c
  s = s.replace(/\^c/gi, "c");

  // Backslash canonical
  // (leave as is; in JS strings user types "\" => it is one char)
  // Accept minus for difference if written as A-B or B-A (optional)
  s = s.replace(/A\s*-\s*B/gi, "A\\B");
  s = s.replace(/B\s*-\s*A/gi, "B\\A");

  // Now remove spaces around tokens more deterministically
  s = s.replace(/\s+/g, "");

  // Universal: "Univ" or "Universal"
  if (s.toLowerCase() === "univ" || s.toLowerCase() === "universal") return "Univ";

  // Empty aliases
  if (s === "{}" || s.toLowerCase() === "empty") return "EMPTY";

  // Normalize A/B case
  s = s.replace(/a/g, "A").replace(/b/g, "B");

  // Normalize intersection operator: allow "&" or "n"
  s = s.replace(/&/g, "n");

  // Normalize union operator:
  // - allow "|" and "+"
  s = s.replace(/\|/g, "U").replace(/\+/g, "U");

  // Accept "AUB" template (union inside)
  // Keep it as AUB (no operator char between)
  // Also accept "A U B" typed without spaces -> "AUB" is fine if they type exactly.
  // If user typed explicit operator: "AUB" is treated as token AUB in tokenizer (we'll expand it).
  // Nothing else needed here.

  // Complement: accept trailing 'c' as postfix (already ASCII).
  // Keep parentheses.
  // Return as compact ASCII expression
  return s;
}

/* ---------------- Parser (recursive descent) ----------------
Grammar (ASCII):
  expr    := union
  union   := inter ( 'U' inter )*
  inter   := diff  ( 'n' diff )*
  diff    := comp  ( '\' comp )*
  comp    := primary ( 'c' )*
  primary := 'A' | 'B' | 'Univ' | 'EMPTY' | 'AUB' | '(' expr ')'
Notes:
  - 'AUB' is treated as (A U B) token shortcut.
  - We also accept 'BUA'.
*/

function parseExpression2(input) {
  const tokens = tokenize2(input);
  const p = new Parser2(tokens);
  const ast = p.parseExpr();
  if (!p.isAtEnd()) throw new Error("Unexpected tokens");
  return ast;
}

function tokenize2(s) {
  const out = [];
  let i = 0;

  function isAlpha(ch) {
    return /[A-Za-z]/.test(ch);
  }

  while (i < s.length) {
    const ch = s[i];

    if (ch === "(" || ch === ")" || ch === "U" || ch === "n" || ch === "\\" || ch === "c") {
      out.push({ type: ch, value: ch });
      i += 1;
      continue;
    }

    // Words: Univ, EMPTY, AUB, BUA, A, B
    if (isAlpha(ch)) {
      let j = i;
      while (j < s.length && isAlpha(s[j])) j += 1;
      const word = s.slice(i, j);

      if (word === "A" || word === "B") out.push({ type: "ID", value: word });
      else if (word === "Univ") out.push({ type: "UNIV", value: word });
      else if (word === "EMPTY") out.push({ type: "EMPTY", value: word });
      else if (word === "AUB" || word === "BUA") out.push({ type: "AUB", value: word });
      else throw new Error("Unknown token: " + word);

      i = j;
      continue;
    }

    throw new Error("Bad char: " + ch);
  }

  out.push({ type: "EOF", value: "" });
  return out;
}

class Parser2 {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  isAtEnd() {
    return this.peek().type === "EOF";
  }

  peek() {
    return this.tokens[this.pos];
  }

  match(type) {
    if (this.peek().type === type) {
      this.pos += 1;
      return true;
    }
    return false;
  }

  consume(type) {
    if (!this.match(type)) throw new Error("Expected " + type);
  }

  // expr -> union
  parseExpr() {
    return this.parseUnion();
  }

  // union -> inter (U inter)*
  parseUnion() {
    let node = this.parseInter();
    while (this.match("U")) {
      const right = this.parseInter();
      node = { kind: "UNION", left: node, right };
    }
    return node;
  }

  // inter -> diff (n diff)*
  parseInter() {
    let node = this.parseDiff();
    while (this.match("n")) {
      const right = this.parseDiff();
      node = { kind: "INTER", left: node, right };
    }
    return node;
  }

  // diff -> comp (\ comp)*
  parseDiff() {
    let node = this.parseComp();
    while (this.match("\\")) {
      const right = this.parseComp();
      node = { kind: "DIFF", left: node, right };
    }
    return node;
  }

  // comp -> primary (c)*
  parseComp() {
    let node = this.parsePrimary();
    while (this.match("c")) {
      node = { kind: "COMP", inner: node };
    }
    return node;
  }

  // primary -> ID | UNIV | EMPTY | AUB | ( expr )
  parsePrimary() {
    const t = this.peek();

    if (this.match("ID")) return { kind: "ID", name: t.value };
    if (this.match("UNIV")) return { kind: "UNIV" };
    if (this.match("EMPTY")) return { kind: "EMPTY" };
    if (this.match("AUB")) {
      // Expand AUB or BUA -> (A U B)
      return { kind: "UNION", left: { kind: "ID", name: "A" }, right: { kind: "ID", name: "B" } };
    }

    if (this.match("(")) {
      const node = this.parseExpr();
      this.consume(")");
      return node;
    }

    throw new Error("Expected primary");
  }
}

function evalAst2(node, inA, inB) {
  switch (node.kind) {
    case "ID":
      if (node.name === "A") return !!inA;
      if (node.name === "B") return !!inB;
      return false;
    case "UNIV":
      return true;
    case "EMPTY":
      return false;
    case "COMP":
      return !evalAst2(node.inner, inA, inB);
    case "UNION":
      return evalAst2(node.left, inA, inB) || evalAst2(node.right, inA, inB);
    case "INTER":
      return evalAst2(node.left, inA, inB) && evalAst2(node.right, inA, inB);
    case "DIFF":
      return evalAst2(node.left, inA, inB) && !evalAst2(node.right, inA, inB);
    default:
      return false;
  }
}
