// These check which options the completion offers at a given place. The `|`
// in each snippet marks the cursor.

import { expect, test } from "bun:test";
import { EditorState } from "@codemirror/state";
import { ensureSyntaxTree } from "@codemirror/language";
import { CompletionContext } from "@codemirror/autocomplete";
import type { CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import { cfml } from "../src/index";

function complete(code: string, explicit = false) {
  const pos = code.indexOf("|");
  const doc = code.slice(0, pos) + code.slice(pos + 1);
  let state = EditorState.create({ doc, selection: { anchor: pos }, extensions: [cfml()] });
  // EditorState.create only parses for a short time. Finish the parse, then
  // update the state so that syntaxTree() returns the finished tree.
  ensureSyntaxTree(state, doc.length, 5000);
  state = state.update({}).state;
  const context = new CompletionContext(state, pos, explicit);
  const labels: string[] = [];
  for (const source of state.languageDataAt<CompletionSource>("autocomplete", pos)) {
    const result = source(context) as CompletionResult | null;
    if (result) for (const option of result.options) labels.push(option.label);
  }
  return labels;
}

function offers(code: string, ...labels: string[]) {
  const found = complete(code);
  for (const label of labels) expect(found, `${label} in ${JSON.stringify(code)}`).toContain(label);
}

function omits(code: string, ...labels: string[]) {
  const found = complete(code);
  for (const label of labels) expect(found, `${label} in ${JSON.stringify(code)}`).not.toContain(label);
}

const fn = (body: string) => `component {\n\tfunction f(required string word, count = 1) {\n\t\t${body}\n\t}\n}`;

test("keywords, built-in functions and scopes are offered", () => {
  offers(fn("ret|"), "return");
  offers(fn("x = arrayL|"), "arrayLen");
  offers(fn("x = listTo|"), "listToArray");
  offers(fn("if (structK|"), "structKeyExists");
  offers(fn("x = argu|"), "arguments");
});

test("snippets are offered at the start of a statement", () => {
  expect(complete(fn("fo|")).filter((l) => l == "for").length).toBeGreaterThanOrEqual(3);
  expect(complete(fn("i|")).filter((l) => l == "if").length).toBeGreaterThanOrEqual(3);
  offers(fn("tr|"), "try");
  offers("compo|", "component");
  offers("component {\n\tpub|\n}", "public");
});

test("statement snippets are not offered inside an expression", () => {
  expect(complete(fn("x = fo|")).filter((l) => l == "for").length).toBe(1);
  offers(fn("xs.map(fun|"), "function");
});

test("types are offered for a return type and for arguments", () => {
  offers("component {\n\tpublic num|\n}", "numeric");
  offers("component {\n\tfunction f(required str|", "string");
  offers("component {\n\tfunction f(a, arr|", "array");
  omits(fn("x = num|"), "numeric");
});

test("nothing is offered inside strings or comments", () => {
  expect(complete(fn('x = "ret|"'))).toEqual([]);
  expect(complete(fn("x = 'ret|'"))).toEqual([]);
  expect(complete(fn("// ret|"))).toEqual([]);
  expect(complete(fn("/* ret| */"))).toEqual([]);
});

test("names are offered inside an interpolation", () => {
  offers(fn('x = "Hello #wo|"'), "word");
  offers(fn('x = "Hello #wo|#"'), "word");
});

test("nothing is offered while naming something new", () => {
  expect(complete(fn("var wo|"))).toEqual([]);
  expect(complete("component {\n\tfunction wo|")).toEqual([]);
  expect(complete(fn("for (var wo|"))).toEqual([]);
  expect(complete(fn("x = { wo|"))).toEqual([]);
});

test("parameters are offered inside their function only", () => {
  offers(fn("return wo|"), "word", "count");
  omits("component {\n\tfunction f(word) {}\n\tfunction g() { return wo| }\n}", "word");
});

test("a var is offered after its declaration, in its function only", () => {
  offers(fn("var total = 0;\n\t\treturn to|"), "total");
  omits(fn("return to|;\n\t\tvar total = 0;"), "total");
  omits("component {\n\tfunction f() { var total = 0; }\n\tfunction g() { return to| }\n}", "total");
});

test("loop variables, local names and caught errors are offered", () => {
  offers(fn("for (var letter in word) { le| }"), "letter");
  offers(fn("for (var i = 1; i <= 3; i++) { x = i|"), "i");
  offers(fn("local.result = 1;\n\t\treturn res|"), "result");
  offers(fn("try {} catch (any err) { er| }"), "err");
});

test("functions, properties and component variables are offered everywhere in the component", () => {
  const code =
    'component {\n\tproperty name="size";\n\tvariables.colors = [];\n\tfunction init() { limit = 3; }\n\tfunction g() {\n\t\t|\n\t}\n\tfunction later() {}\n}';
  const found = complete(code, true);
  for (const label of ["size", "colors", "limit", "init", "g", "later"]) expect(found).toContain(label);
});

test("closure parameters are offered inside the closure only", () => {
  offers(fn("xs.map(function(item) { return it| })"), "item");
  offers(fn("xs.map((item) => it|)"), "item");
  offers(fn("xs.each(item => it|)"), "item");
  omits(fn("xs.map((item) => 1);\n\t\tx = it|"), "item");
});

test("after a scope and a dot, the names in that scope are offered", () => {
  const code = 'component {\n\tproperty name="size";\n\tfunction f(required word) {\n\t\tvar n = 1;\n\t\tlocal.m = 2;\n\t\tx = SCOPE.|\n\t}\n}';
  const at = (scope: string) => complete(code.replace("SCOPE", scope), true);
  expect(at("arguments")).toEqual(["word"]);
  expect(at("local")).toContain("n");
  expect(at("local")).toContain("m");
  expect(at("local")).not.toContain("word");
  expect(at("variables")).toContain("size");
  expect(at("this")).toContain("f");
  expect(at("variables")).not.toContain("len");
});

test("after another dot, member functions are offered, but not keywords or variables", () => {
  const found = complete(fn("x = word.|"), true);
  expect(found).toContain("len");
  expect(found).toContain("each");
  expect(found).toContain("keyExists");
  expect(found).not.toContain("word");
  expect(found).not.toContain("return");
  offers(fn("x = word.uCase().listToA|"), "listToArray");
  offers(fn("x = [1, 2].ma|"), "map");
});

test("completion follows keywords written in capitals", () => {
  offers("COMPONENT {\n\tPUBLIC FUNCTION f(amount) {\n\t\tRETURN am|\n\t}\n}", "amount");
});
