import { parser } from "./syntax.grammar";
import {
  LRLanguage,
  LanguageSupport,
  indentNodeProp,
  foldNodeProp,
  foldInside,
  delimitedIndent,
  continuedIndent,
} from "@codemirror/language";
import { cfmlCompletion, localCompletionSource, snippets } from "./complete";

export { cfmlCompletion, localCompletionSource, snippets };

export const cfmlLanguage = LRLanguage.define({
  name: "cfml",
  parser: parser.configure({
    props: [
      indentNodeProp.add({
        "Block ComponentBody StructExpression": delimitedIndent({ closing: "}" }),
        "ArrayExpression": delimitedIndent({ closing: "]" }),
        "ArgList ParamList ParenthesizedExpression": delimitedIndent({ closing: ")" }),
        // Labels sit one level in, and the statements under them two.
        SwitchBody: (context) => {
          const after = context.textAfter;
          const closed = /^\s*\}/.test(after);
          const isLabel = /^\s*(case|default)\b/i.test(after);
          return context.baseIndent + (closed ? 0 : isLabel ? 1 : 2) * context.unit;
        },
        "IfStatement ForStatement WhileStatement DoStatement": continuedIndent({ except: /^\s*(\{|else\b)/i }),
        "ExpressionStatement VariableDeclaration ReturnStatement": continuedIndent(),
      }),
      foldNodeProp.add({
        "Block ComponentBody SwitchBody StructExpression ArrayExpression": foldInside,
        BlockComment(tree) {
          return { from: tree.from + 2, to: tree.to - 2 };
        },
      }),
    ],
  }),
  languageData: {
    commentTokens: { line: "//", block: { open: "/*", close: "*/" } },
    closeBrackets: { brackets: ["(", "[", "{", "'", '"'] },
    indentOnInput: /^\s*(?:case |default:|\}|\]|\))$/,
  },
});

export function cfml() {
  return new LanguageSupport(cfmlLanguage, [
    cfmlLanguage.data.of({ autocomplete: localCompletionSource }),
    cfmlLanguage.data.of({ autocomplete: cfmlCompletion }),
  ]);
}
