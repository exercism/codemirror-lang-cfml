// These check the indentation the editor gives a new line, and what folds.
// The `|` in each snippet marks the cursor.

import { expect, test } from "bun:test";
import { EditorState } from "@codemirror/state";
import { ensureSyntaxTree, foldable, getIndentation, indentUnit } from "@codemirror/language";
import { cfml } from "../src/index";

function stateFor(doc: string) {
  let state = EditorState.create({ doc, extensions: [cfml(), indentUnit.of("  ")] });
  // EditorState.create only parses for a short time. Finish the parse, then
  // update the state so that syntaxTree() returns the finished tree.
  ensureSyntaxTree(state, doc.length, 5000);
  return state.update({}).state;
}

function indentAt(code: string) {
  const pos = code.indexOf("|");
  const doc = code.slice(0, pos) + code.slice(pos + 1);
  return getIndentation(stateFor(doc), pos);
}

test("a line inside a block is indented", () => {
  expect(indentAt("component {\n|")).toBe(2);
  expect(indentAt("component {\n  function f() {\n|")).toBe(4);
  expect(indentAt("component {\n  function f() {\n    x = 1\n|")).toBe(4);
  expect(indentAt("if (a) {\n|\n}")).toBe(2);
});

test("a closing brace lines up with its opening line", () => {
  expect(indentAt("component {\n  function f() {\n    x = 1\n  |}")).toBe(2);
  expect(indentAt("component {\n|}")).toBe(0);
});

test("lines inside struct, array and argument brackets are indented", () => {
  expect(indentAt("x = {\n|")).toBe(2);
  expect(indentAt("x = [\n|")).toBe(2);
});

test("case bodies are indented under their label", () => {
  expect(indentAt('switch (x) {\n  case "a":\n|')).toBe(4);
});

test("blocks, components and structs fold", () => {
  const doc = "component {\n  function f() {\n    x = 1\n  }\n}\n";
  const state = stateFor(doc);
  const line1 = state.doc.line(1);
  expect(foldable(state, line1.from, line1.to)).toEqual({ from: line1.to, to: state.doc.line(5).from });
  const line2 = state.doc.line(2);
  expect(foldable(state, line2.from, line2.to)).toEqual({ from: line2.to, to: state.doc.line(4).from + 2 });
});

test("block comments fold", () => {
  const doc = "/**\n * Doc\n */\ncomponent {}\n";
  const state = stateFor(doc);
  expect(foldable(state, 0, 3)).not.toBeNull();
});
