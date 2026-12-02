import type { Element, ElementContent, Properties } from "hast";
import { find, html } from "property-information";

export function element(tagName: string, properties: Properties = {}, children: ElementContent[] = []): Element {
  return { type: "element", tagName, properties, children };
}

export function htmlProperties(attributes: Record<string, unknown>): Properties {
  const properties: Properties = {};
  for (const [name, value] of Object.entries(attributes)) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      properties[find(html, name).property] = value;
    }
  }
  return properties;
}
