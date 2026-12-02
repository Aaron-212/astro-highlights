import {
  codeToTokens,
  isRegisteredLanguage,
  isSupportedLanguage,
  type Theme,
  type ThemeFamily,
} from "@pierre/highlights";
import pierreDark from "@pierre/highlights/themes/pierre-dark";
import pierreLight from "@pierre/highlights/themes/pierre-light";
import type { Element, ElementContent } from "hast";
import { parseFenceMeta } from "./fence-meta.js";
import { element, htmlProperties } from "./hast.js";
import {
  codeFrame,
  lineNumbers,
  type HighlightsTransformer,
  type HighlightsTransformerContext,
} from "./transformers.js";

export interface HighlightsOptions {
  themes?: {
    light: Theme | ThemeFamily;
    dark: Theme | ThemeFamily;
  };
  langAlias?: Record<string, string>;
  /** Display line numbers by default. Defaults to false. */
  lineNumbers?: boolean;
  /** Display the Copy button by default. Defaults to true. */
  copyButton?: boolean;
  /** Additional fence languages to leave untouched. Math and Mermaid are always excluded. */
  excludeLangs?: string[];
  /** Render lines at or above this length without syntax styles. Defaults to no limit. */
  tokenizeMaxLineLength?: number;
  transformers?: HighlightsTransformer[];
}

interface HighlightInput {
  source: string;
  language: string;
  meta?: string;
  title?: string;
  pre: Element;
  code: Element;
}

export function highlightToHast(input: HighlightInput, options: HighlightsOptions): Element {
  const { pre, code: codeNode, meta = "" } = input;
  const code = input.source.replace(/\n$/, "");
  const aliases = options.langAlias;
  const alias = aliases && Object.hasOwn(aliases, input.language) ? aliases[input.language] : input.language;
  const supported = isSupportedLanguage(alias) || isRegisteredLanguage(alias);
  if (!supported) {
    console.warn(`[astro-highlights] Unsupported language ${JSON.stringify(alias)}. Rendering as plain text.`);
  }
  const lang = supported ? alias : "plaintext";
  const parsedMeta = parseFenceMeta(meta);
  const title = input.title ?? (typeof parsedMeta.title === "string" ? parsedMeta.title : undefined);
  const themes = options.themes ?? { light: pierreLight, dark: pierreDark };
  const result = codeToTokens(code, {
    lang,
    themes,
    tokenizeMaxLineLength: options.tokenizeMaxLineLength,
    defaultColor: false,
  });
  const context: HighlightsTransformerContext = {
    code,
    lang,
    meta,
    parsedMeta,
    title: title?.trim() || undefined,
    themeStyle: result.rootStyle,
    options: {
      ...options,
      themes,
      lineNumbers:
        typeof parsedMeta.lineNumbers === "boolean" ? parsedMeta.lineNumbers : (options.lineNumbers ?? false),
      copyButton: typeof parsedMeta.copyButton === "boolean" ? parsedMeta.copyButton : (options.copyButton ?? true),
    },
  };
  const transformers = [lineNumbers, codeFrame, ...(options.transformers ?? [])];

  const children: ElementContent[] = [];
  for (const [index, tokens] of (code === "" ? [] : result.tokens).entries()) {
    const spans = tokens.map((token) => {
      const properties = htmlProperties(token.htmlAttrs ?? {});
      properties.style = [
        ...Object.entries(token.htmlStyle ?? {}).map(([name, value]) => `${name}:${value}`),
        properties.style,
      ]
        .filter(Boolean)
        .join(";");
      const span = element("span", properties, [{ type: "text", value: token.content }]);
      for (const transformer of transformers) transformer.span?.(span, context);
      return span;
    });
    const line = element("span", { className: ["line"] }, spans);
    for (const transformer of transformers) transformer.line?.(line, context, index + 1);
    if (index > 0) children.push({ type: "text", value: "\n" });
    children.push(line);
  }

  const highlightedCode = { ...codeNode, properties: { ...codeNode.properties }, children };
  for (const transformer of transformers) transformer.code?.(highlightedCode, context);

  const classes = pre.properties.className;
  const highlightedPre: Element = {
    ...pre,
    properties: {
      ...pre.properties,
      className: [
        ...(Array.isArray(classes) ? classes : typeof classes === "string" ? [classes] : []),
        "astro-highlights",
      ],
      tabIndex: pre.properties.tabIndex ?? 0,
      style: [result.rootStyle, pre.properties.style].filter(Boolean).join(";"),
    },
    children: pre.children.map((child) => (child === codeNode ? highlightedCode : child)),
  };
  for (const transformer of transformers) transformer.pre?.(highlightedPre, context);

  let root = highlightedPre;
  for (const transformer of transformers) root = transformer.root?.(root, context) ?? root;
  return root;
}
