import { defineHastPlugin, type HastPluginDefinition } from "satteri";
import { highlightToHast, type HighlightsOptions } from "./core.js";

export type { HighlightsOptions } from "./core.js";
export type { FenceMeta } from "./fence-meta.js";
export type { HighlightsTransformer, HighlightsTransformerContext } from "./transformers.js";

export function highlightsHast(options: HighlightsOptions = {}): HastPluginDefinition {
  const excluded = new Set(["math", "mermaid", ...(options.excludeLangs ?? [])]);

  return defineHastPlugin({
    name: "astro-highlights-hast",
    element: {
      filter: ["pre"],
      visit(pre, ctx) {
        const code = pre.children.find((child) => child.type === "element" && child.tagName === "code");
        if (!code || code.type !== "element") return;
        const classes = pre.properties.className;
        if (Array.isArray(classes) && classes.includes("astro-highlights")) return;

        const languageClass = Array.isArray(code.properties.className)
          ? code.properties.className.find((value) => typeof value === "string" && value.startsWith("language-"))
          : undefined;
        const dataLanguage = code.data && "lang" in code.data ? code.data.lang : undefined;
        const language =
          typeof dataLanguage === "string" ? dataLanguage : (languageClass?.slice("language-".length) ?? "plaintext");
        if (excluded.has(language)) return;

        const meta = code.data && "meta" in code.data ? code.data.meta : undefined;
        return highlightToHast(
          { source: ctx.textContent(code), language, meta: typeof meta === "string" ? meta : undefined, pre, code },
          options,
        );
      },
    },
  });
}
