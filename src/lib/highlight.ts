// GitHub light and dark colors, the same theme shadcn/ui uses.
const colors = {
  comment: "text-[#6a737d]",
  string: "text-[#032f62] dark:text-[#9ecbff]",
  tag: "text-[#22863a] dark:text-[#85e89d]",
  constant: "text-[#005cc5] dark:text-[#79b8ff]",
  name: "text-[#6f42c1] dark:text-[#b392f0]",
  keyword: "text-[#d73a49] dark:text-[#f97583]",
};

// Order matters: the first alternative that matches at a position wins.
const patterns: [keyof typeof colors, RegExp][] = [
  ["comment", /\/\/.*|\/\*.*?\*\//],
  ["string", /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/],
  ["tag", /(?<=(?<!\w)<\/?)[a-z][\w-]*/],
  ["constant", /(?<=(?<!\w)<\/?)[A-Z][\w.]*/],
  ["name", /(?<![\w.])[a-zA-Z][\w-]*(?==["{])/],
  [
    "keyword",
    /(?<![\w.])(?:import|export|default|from|as|function|return|const|let|if|else|for|of|in|new|typeof|async|await|type|interface|extends|continue|break|while|try|catch|throw)\b/,
  ],
  [
    "constant",
    /(?<![\w.])(?:null|undefined|true|false|\d[\d.]*|[A-Z][A-Z\d_]+)\b|(?<=: )(?:string|number|boolean)\b/,
  ],
  ["name", /[A-Za-z_]\w*(?=\()|(?<=new |: |<)[A-Z]\w*/],
  ["keyword", /\.\.\.|=>|[=!]==?|&&|\|\||\?\??|(?<= )[<>]=?(?= )|[-+*%]=?|(?<!<)\/(?!>)|=/],
];

const syntax = new RegExp(
  patterns.map(([, pattern]) => `(${pattern.source})`).join("|"),
  "g",
);

// shortcut: one line of TSX at a time, so block comments and template strings
// that span lines stay plain. Switch to Shiki when a component needs them.
export function highlight(line: string) {
  const tokens: { text: string; color?: string }[] = [];
  let end = 0;
  for (const match of line.matchAll(syntax)) {
    if (match.index > end) tokens.push({ text: line.slice(end, match.index) });
    const kind = patterns[match.slice(1).findIndex((text) => text != null)][0];
    tokens.push({ text: match[0], color: colors[kind] });
    end = match.index + match[0].length;
  }
  if (end < line.length) tokens.push({ text: line.slice(end) });
  return tokens;
}
