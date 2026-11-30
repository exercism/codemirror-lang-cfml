import { syntaxTree } from "@codemirror/language";
import { snippetCompletion } from "@codemirror/autocomplete";
import type { Completion, CompletionContext, CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import type { Text } from "@codemirror/state";
import type { SyntaxNode, Tree } from "@lezer/common";
import { builtinFunctions, keywords, memberFunctions, scopes, types } from "./builtins";
import { completeWords } from "./complete-words";
import { onlyAtCursor } from "./typed-word";

/// Snippets for the constructs people type most often.
export const snippets: readonly Completion[] = [
  snippetCompletion("component {\n\t${}\n}", {
    label: "component",
    detail: "definition",
    type: "keyword",
  }),
  snippetCompletion("function ${name}(${params}) {\n\t${}\n}", {
    label: "function",
    detail: "definition",
    type: "keyword",
  }),
  snippetCompletion("public ${any} function ${name}(${params}) {\n\t${}\n}", {
    label: "public",
    detail: "function definition",
    type: "keyword",
  }),
  snippetCompletion("private ${any} function ${name}(${params}) {\n\t${}\n}", {
    label: "private",
    detail: "function definition",
    type: "keyword",
  }),
  snippetCompletion("function(${params}) {\n\t${}\n}", {
    label: "function",
    detail: "closure",
    type: "keyword",
  }),
  snippetCompletion("if (${condition}) {\n\t${}\n}", {
    label: "if",
    detail: "block",
    type: "keyword",
  }),
  snippetCompletion("if (${condition}) {\n\t${}\n} else {\n\t${}\n}", {
    label: "if",
    detail: "/ else block",
    type: "keyword",
  }),
  snippetCompletion("else if (${condition}) {\n\t${}\n}", {
    label: "else if",
    detail: "branch",
    type: "keyword",
  }),
  snippetCompletion("for (var ${i} = 1; ${i} <= ${n}; ${i}++) {\n\t${}\n}", {
    label: "for",
    detail: "loop",
    type: "keyword",
  }),
  snippetCompletion("for (var ${item} in ${items}) {\n\t${}\n}", {
    label: "for",
    detail: "in loop",
    type: "keyword",
  }),
  snippetCompletion("while (${condition}) {\n\t${}\n}", {
    label: "while",
    detail: "loop",
    type: "keyword",
  }),
  snippetCompletion("do {\n\t${}\n} while (${condition});", {
    label: "do",
    detail: "loop",
    type: "keyword",
  }),
  snippetCompletion('switch (${value}) {\n\tcase ${"a"}:\n\t\t${}\n\t\tbreak;\n\tdefault:\n\t\t${}\n}', {
    label: "switch",
    detail: "block",
    type: "keyword",
  }),
  snippetCompletion("try {\n\t${}\n} catch (any ${e}) {\n\t${}\n}", {
    label: "try",
    detail: "/ catch block",
    type: "keyword",
  }),
  snippetCompletion("var ${name} = ${value};", {
    label: "var",
    detail: "declaration",
    type: "keyword",
  }),
  snippetCompletion('property name="${name}" type="${string}";', {
    label: "property",
    detail: "declaration",
    type: "keyword",
  }),
  snippetCompletion('throw(type="${type}", message="${message}");', {
    label: "throw",
    detail: "error",
    type: "keyword",
  }),
];

// Snippets that are expressions, so they fit anywhere.
const expressionSnippets = snippets.filter((s) => s.detail == "closure");

const keywordOptions: Completion[] = keywords.map((label) => ({ label, type: "keyword" }));
const functionOptions: Completion[] = builtinFunctions.map((label) => ({ label, type: "function" }));
const scopeOptions: Completion[] = scopes.map((label) => ({ label, type: "namespace" }));
const typeOptions: Completion[] = types.map((label) => ({ label, type: "type" }));
const memberOptions: Completion[] = [...new Set(memberFunctions)].map((label) => ({ label, type: "method" }));

const functionNodes = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunction"]);

// Scopes whose names completion knows after a dot, as in `arguments.` or `this.`.
const localScopes = new Set(["local", "arguments"]);
const componentScopes = new Set(["variables", "this"]);

function text(doc: Text, node: SyntaxNode) {
  return doc.sliceString(node.from, node.to);
}

// Each name, with the completion type it shows as.
type Names = Map<string, string>;

function add(names: Names, name: string, type: string) {
  if (name && !names.has(name)) names.set(name, type);
}

// The parameters of a function, a closure or an arrow function.
function parameters(fn: SyntaxNode, doc: Text, names: Names) {
  const list = fn.getChild("ParamList");
  if (!list) {
    const single = fn.getChild("VariableDefinition");
    if (single && fn.name == "ArrowFunction") add(names, text(doc, single), "variable");
    return;
  }
  for (const param of list.getChildren("Parameter")) {
    const name = param.getChild("VariableDefinition");
    if (name) add(names, text(doc, name), "variable");
  }
}

// Visits every node inside `node`, without going into nested functions.
function walkBody(node: SyntaxNode, visit: (n: SyntaxNode) => void) {
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (functionNodes.has(child.name)) continue;
    visit(child);
    walkBody(child, visit);
  }
}

// For `local.total` or `variables.total`, the scope's name in lower case.
function scopeOf(member: SyntaxNode, doc: Text) {
  const base = member.firstChild;
  return base && base.name == "VariableName" && base.nextSibling?.name == "." ? text(doc, base).toLowerCase() : null;
}

// The names a function keeps to itself: `var` declarations, `local.` names,
// loop variables and caught errors. If `before` is given, only the names
// declared before that position count.
function functionLocals(fn: SyntaxNode, doc: Text, names: Names, before?: number) {
  walkBody(fn, (node) => {
    if (before != null && node.from >= before) return;
    if (node.name == "VariableDefinition") {
      const parent = node.parent!.name;
      if (parent == "VariableDeclaration" || parent == "ForSpec" || parent == "CatchClause") {
        add(names, text(doc, node), "variable");
      } else if (parent == "ForInSpec" && node.prevSibling?.name == "var") {
        add(names, text(doc, node), "variable");
      }
    } else if (node.name == "AssignmentExpression" || node.name == "ForInSpec") {
      const target = node.name == "ForInSpec" ? node.getChild("MemberExpression") : node.firstChild;
      if (target?.name == "MemberExpression" && scopeOf(target, doc) == "local") {
        const prop = target.getChild("PropertyName");
        if (prop) add(names, text(doc, prop), "variable");
      }
    }
  });
}

// Whether a name belongs to a function around `node`.
function isLocalTo(node: SyntaxNode, name: string, doc: Text) {
  for (let p: SyntaxNode | null = node.parent; p; p = p.parent) {
    if (functionNodes.has(p.name)) {
      const names: Names = new Map();
      parameters(p, doc, names);
      functionLocals(p, doc, names);
      if (names.has(name)) return true;
    }
  }
  return false;
}

// `property name="total";` and `property numeric total;` both name `total`.
function propertyName(prop: SyntaxNode, doc: Text) {
  let bare: string | null = null;
  for (const attr of prop.getChildren("TagAttribute")) {
    const key = attr.getChild("AttributeName");
    if (!key) continue;
    const value = key.nextSibling;
    if (!value) bare = text(doc, key);
    else if (text(doc, key).toLowerCase() == "name" && value.name == "String") {
      return text(doc, value).slice(1, -1);
    }
  }
  return bare;
}

const componentCache = new WeakMap<Tree, Names>();

// The names the whole component or script can see: its functions and
// properties, and every variable set outside a function's own scope (as in
// `total = 0`, `variables.total = 0` or `this.total = 0`).
function componentNames(tree: Tree, doc: Text): Names {
  const cached = componentCache.get(tree);
  if (cached) return cached;
  const names: Names = new Map();
  tree.iterate({
    enter(ref) {
      const node = ref.node;
      if (node.name == "FunctionDeclaration") {
        const name = node.getChild("VariableDefinition");
        if (name) add(names, text(doc, name), "function");
      } else if (node.name == "PropertyDeclaration") {
        const name = propertyName(node, doc);
        if (name) add(names, name, "property");
      } else if (node.name == "AssignmentExpression" || node.name == "ForInSpec") {
        const target =
          node.name == "ForInSpec"
            ? node.getChild("VariableDefinition") ?? node.getChild("MemberExpression")
            : node.firstChild;
        if (!target || target.prevSibling?.name == "var") return;
        if (target.name == "VariableName" || target.name == "VariableDefinition") {
          const name = text(doc, target);
          if (!isLocalTo(node, name, doc)) add(names, name, "variable");
        } else if (target.name == "MemberExpression") {
          const scope = scopeOf(target, doc);
          const prop = target.getChild("PropertyName");
          if (scope && componentScopes.has(scope) && prop) add(names, text(doc, prop), "variable");
        }
      }
    },
  });
  componentCache.set(tree, names);
  return names;
}

// The names visible at `pos`: the parameters and earlier locals of the
// functions around it, then the component's names. If `scope` is given,
// only the names that scope holds.
function namesAt(tree: Tree, doc: Text, pos: number, scope?: string): Names {
  const names: Names = new Map();
  if (scope == null || localScopes.has(scope)) {
    for (let p: SyntaxNode | null = tree.resolveInner(pos, -1); p; p = p.parent) {
      if (!functionNodes.has(p.name)) continue;
      if (scope != "local") parameters(p, doc, names);
      if (scope != "arguments") functionLocals(p, doc, names, pos);
      if (scope) break;
    }
  }
  if (scope == null || componentScopes.has(scope)) {
    for (const [name, type] of componentNames(tree, doc)) add(names, name, type);
  }
  return names;
}

function toOptions(context: CompletionContext, names: Names): Completion[] {
  const written = [...names].filter(([label]) => !onlyAtCursor(context, label));
  return written.map(([label, type]) => ({ label, type, boost: 1 }));
}

const dontComplete = new Set(["LineComment", "BlockComment", "PropertyDefinition", "AttributeName", "Number"]);

const identifier = /[\w$]+$/;

// True when the cursor sits in a string's text, outside any `#...#`.
function inStringText(node: SyntaxNode) {
  for (let p: SyntaxNode | null = node; p; p = p.parent) {
    if (p.name == "Interpolation" || p.name == "HashExpression") return false;
    if (p.name == "String") return true;
  }
  return false;
}

type Place =
  | { kind: "none" }
  | { kind: "member"; from: number; scope: string | null }
  | { kind: "type"; from: number }
  | { kind: "expression"; from: number; statementStart: boolean };

// A parameter's type comes first, or after `required`.
const typeSlot = /(?:^\(|,|\brequired)\s*$/i;

const statementStart = /(?:^|[;{}])\s*(?:(?:public|private|package|remote|static|final|abstract)\s+)*$/i;

// Works out what kind of name the cursor is on.
function describe(context: CompletionContext): Place | null {
  const { state, pos } = context;
  const node = syntaxTree(state).resolveInner(pos, -1);
  if (dontComplete.has(node.name) || inStringText(node)) return { kind: "none" };
  const word = context.matchBefore(identifier);
  const from = word ? word.from : pos;
  const line = state.doc.lineAt(from);
  const before = line.text.slice(0, from - line.from);
  const member = /(?:([\w$]+)\s*|[)\]]\s*)\??\.\s*$/.exec(before);
  if (!word && !context.explicit && !member) return null;
  if (member) return { kind: "member", from, scope: member[1] ? member[1].toLowerCase() : null };
  if (node.name == "VariableDefinition" || node.name == "TypeName") {
    const param = node.parent;
    const list = param?.parent;
    if (param?.name == "Parameter" && list?.name == "ParamList" && list.parent?.name != "ArrowFunction") {
      if (typeSlot.test(state.doc.sliceString(list.from, from))) return { kind: "type", from };
    }
    if (node.name == "VariableDefinition") return { kind: "none" };
  }
  return { kind: "expression", from, statementStart: statementStart.test(before) };
}

/// Completes the names declared in the file that are in scope at the
/// cursor. After `arguments.`, `local.`, `variables.` or `this.` it offers
/// the names that scope holds.
export const localCompletionSource: CompletionSource = (context: CompletionContext): CompletionResult | null => {
  const found = describe(context);
  if (!found || found.kind == "none" || found.kind == "type") return null;
  const tree = syntaxTree(context.state);
  const doc = context.state.doc;
  if (found.kind == "member") {
    const scope = found.scope;
    if (!scope || !(localScopes.has(scope) || componentScopes.has(scope))) return null;
    return { from: found.from, options: toOptions(context, namesAt(tree, doc, context.pos, scope)), validFor: identifier };
  }
  return { from: found.from, options: toOptions(context, namesAt(tree, doc, context.pos)), validFor: identifier };
};

/// Completes keywords, built-in functions, scopes, types and snippets, and
/// member functions after a dot.
export const cfmlCompletion: CompletionSource = (context: CompletionContext) => {
  const found = describe(context);
  if (!found || found.kind == "none") return null;
  if (found.kind == "type") return { from: found.from, options: typeOptions, validFor: identifier };
  if (found.kind == "member") {
    if (found.scope && (localScopes.has(found.scope) || componentScopes.has(found.scope))) return null;
    return { from: found.from, options: memberOptions, validFor: identifier };
  }
  const options = [...keywordOptions, ...functionOptions, ...scopeOptions, ...expressionSnippets];
  if (found.statementStart) options.push(...snippets.filter((s) => !expressionSnippets.includes(s)), ...typeOptions);
  return completeWords(options)(context);
};
