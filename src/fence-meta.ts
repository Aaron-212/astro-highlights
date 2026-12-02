export type FenceMeta = Readonly<Record<string, string | boolean | undefined>>;

export function parseFenceMeta(meta: string): FenceMeta {
  const parsed = Object.create(null) as Record<string, string | boolean>;
  // Tokenize before interpreting assignments so quoted text cannot introduce a flag.
  const tokens = meta.matchAll(/(?:[^\s"']+|"(?:\\.|[^"\\])*(?:"|$)|'(?:\\.|[^'\\])*(?:'|$))+/g);
  for (const [token] of tokens) {
    const assignment = /^([\w-]+)(?:=(.*))?$/s.exec(token);
    if (!assignment) continue;
    const [, key, value] = assignment;

    if (value === undefined || value === "true" || value === "false") {
      parsed[key] = value !== "false";
    } else if (value.startsWith('"') || value.startsWith("'")) {
      const quote = value[0];
      const quotedValue = /^(["'])((?:\\.|(?!\1)[^\\])*)\1$/s.exec(value);
      if (quotedValue) {
        parsed[key] = quotedValue[2].replace(/\\([\\'"])/g, (match, char) =>
          char === quote || char === "\\" ? char : match,
        );
      }
    } else if (!/["']/.test(value)) {
      parsed[key] = value;
    }
  }
  return parsed;
}
