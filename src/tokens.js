// Hand-written tokenizers for CFScript.
//
// trackNewline and insertSemicolon are adapted from @lezer/javascript
// (MIT licence, copyright Marijn Haverbeke and others). CFScript, like
// JavaScript, lets a line break end a statement.

import { ExternalTokenizer, ContextTracker } from "@lezer/lr";
import {
  insertSemi, spaces, newline, BlockComment, LineComment,
  _if, _else, elseif, _for, _while, _do, _switch, _case, _default, _break, _continue, _return,
  _try, _catch, _finally, _throw, rethrow, _function, _var, _new, _import, _in, _null,
  _true, _false, not, and, or, xor, eqv, imp, mod, eq, neq, is, gt, lt, gte, lte, ge, le,
  contains, component, _interface, property, required, Modifier, ScriptTagName,
} from "./syntax.grammar.terms";

export const trackNewline = new ContextTracker({
  start: false,
  shift(context, term) {
    return term == LineComment || term == BlockComment || term == spaces ? context : term == newline;
  },
  strict: false,
});

const braceR = 125;

// If the next token can't continue the statement, a line break, a closing
// brace or the end of the file ends it.
export const insertSemicolon = new ExternalTokenizer(
  (input, stack) => {
    const { next } = input;
    if (next == braceR || next == -1 || stack.context) input.acceptToken(insertSemi);
  },
  { contextual: true, fallback: true }
);

// CFML keywords are case-insensitive, so `IF`, `If` and `if` are all the same.
const keywords = {
  if: _if, else: _else, elseif, for: _for, while: _while, do: _do, switch: _switch,
  break: _break, continue: _continue, return: _return, try: _try,
  catch: _catch, finally: _finally, throw: _throw, rethrow, function: _function, var: _var,
  new: _new, import: _import, in: _in, null: _null, true: _true, false: _false,
  not, and, or, xor, eqv, imp, mod, eq, neq, is, gt, lt, gte, lte, ge, le, contains,
  __proto__: null,
};

export function specializeKeyword(value) {
  const found = keywords[value.toLowerCase()];
  return found == null ? -1 : found;
}

// These words are keywords in some places only, so they can still be names.
const softKeywords = {
  case: _case, default: _default, component, interface: _interface, property, required,
  public: Modifier, private: Modifier, package: Modifier, remote: Modifier,
  static: Modifier, final: Modifier, abstract: Modifier,
  __proto__: null,
};

// Tags that CFScript can write as statements without the `cf` prefix, as in
// `lock name="x" { }` or `abort;`. Any word starting with `cf`, such as
// `cfloop` or `cfhttp`, can also start a tag statement.
export const scriptTags = [
  "abort", "content", "cookie", "directory", "dump", "execute", "exit", "file", "flush",
  "header", "http", "include", "location", "lock", "log", "loop", "mail", "output", "param",
  "query", "savecontent", "setting", "thread", "timer", "transaction", "zip",
];

const scriptTagSet = new Set(scriptTags);

export function extendKeyword(value) {
  const lower = value.toLowerCase();
  const soft = softKeywords[lower];
  if (soft != null) return soft;
  if (scriptTagSet.has(lower) || /^cf[a-z]+$/.test(lower)) return ScriptTagName;
  return -1;
}
