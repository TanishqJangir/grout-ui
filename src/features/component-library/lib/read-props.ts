import ts from "typescript";

export type PropInfo = {
  name: string;
  type: string;
  required: boolean;
  // Undefined when the component sets no default.
  fallback?: string;
};

const isExported = (node: ts.Node) =>
  ts.canHaveModifiers(node) &&
  (ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

// One line, double quotes, no trailing commas: how the docs table shows code.
const tidy = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .replace(/'([^'\\]*)'/g, '"$1"')
    .replace(/,\s*([\]}])/g, " $1")
    .replace(/\[\s/g, "[")
    .replace(/\s\]/g, "]")
    .trim();

// Reads a component's props straight from its source: names and types from the
// props type, defaults from the destructured parameter. Private type aliases and
// constants are inlined, since a reader cannot see them; exported names are kept,
// except unions, whose options are the point (a reader needs "a" | "b", not a name).
export function readProps(source: string, component: string): PropInfo[] {
  const file = ts.createSourceFile("c.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const aliases = new Map<string, string>();
  const constants = new Map<string, string>();
  let fn: ts.FunctionDeclaration | undefined;

  for (const node of file.statements) {
    if (ts.isTypeAliasDeclaration(node) && (!isExported(node) || ts.isUnionTypeNode(node.type)))
      aliases.set(node.name.text, node.type.getText(file));
    if (ts.isVariableStatement(node))
      for (const d of node.declarationList.declarations)
        if (ts.isIdentifier(d.name) && d.initializer) constants.set(d.name.text, d.initializer.getText(file));
    if (ts.isFunctionDeclaration(node) && node.name?.text === component) fn = node;
  }
  if (!fn) throw new Error(`readProps: no function ${component}`);

  const param = fn.parameters[0];
  if (!param) return [];
  if (!param.type || !ts.isTypeLiteralNode(param.type))
    throw new Error(`readProps: ${component} props must be an inline type literal`);

  const defaults = new Map<string, string>();
  if (ts.isObjectBindingPattern(param.name))
    for (const el of param.name.elements)
      if (el.initializer && ts.isIdentifier(el.name)) {
        const text = el.initializer.getText(file);
        defaults.set(el.name.text, constants.get(text) ?? text);
      }

  return param.type.members.filter(ts.isPropertySignature).map((member) => {
    const name = member.name.getText(file);
    const typeText = member.type?.getText(file) ?? "unknown";
    const fallback = defaults.get(name);
    return {
      name,
      type: tidy(aliases.get(typeText) ?? typeText),
      required: !member.questionToken,
      fallback: fallback === undefined ? undefined : tidy(fallback),
    };
  });
}
