# astro-highlights

> [!IMPORTANT]
> This repository has been migrated to [`Aaron-212/astro-integrations`](https://github.com/Aaron-212/astro-integrations/tree/main/packages/astro-highlights) and archived. All future development, issues, and releases happen there.

Highlight Markdown and Sätteri-backed MDX code blocks in Astro 7 with `@pierre/highlights`. Highlighting runs on the server;
light and dark colors follow your device preferences.

## Use in Astro

Install the integration:

```sh
pnpm add @aaron212/astro-highlights
```

Add it to `astro.config.ts`:

```ts
import highlights from "@aaron212/astro-highlights";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [highlights()],
});
```

Astro 7 uses Sätteri by default. The integration adds its HAST plugin, loads its stylesheet, and sets
`markdown.syntaxHighlight: false` to disable Shiki. Existing Sätteri plugins and features are preserved. If another
integration replaces the processor, place `highlights()` after it.

Fenced and indented code blocks receive highlighting. Unknown languages render as plain text. Math and Mermaid blocks
remain untouched so other plugins can render them. Use this package's `<Highlights />` component for code in `.astro` files.

## Add a filename to a code block

Add `title=filename` to the opening fence to display the filename above the code in a frame. Use single or double quotes
for values with spaces, and escape a matching quote with a backslash, as in `title="My \"quoted\" file.ts"`. When a key
appears more than once, its last value wins.

````markdown
```ts title="src/config.ts"
export const port = 4321;
```
````

For code in `.astro` files, pass `title="src/config.ts"` to `<Highlights />`.

## Configure the Copy button

The **Copy** button is enabled by default and appears after JavaScript loads. Titled blocks show it next to the filename.
On untitled blocks, it floats at the top right and appears on hover, on keyboard focus, or on devices without hover.
Set `highlights({ copyButton: false })` to turn it off site-wide.

Use `copyButton`, `copyButton=true`, or `copyButton=false` in a Markdown fence to override the default. In an Astro component, pass
`copyButton={true}` or `copyButton={false}` to `<Highlights />`. Clipboard access requires HTTPS or localhost.

## Display line numbers

Set `lineNumbers` in your Astro integration config to choose the default for Markdown and `<Highlights />`. The default
is `false`, including when you use `<Highlights />` on its own.

```ts
export default defineConfig({
  integrations: [highlights({ lineNumbers: true })],
});
```

Add `lineNumbers`, `lineNumbers=true`, or `lineNumbers=false` to an opening fence to override the default for that block.

````markdown
```ts title="src/config.ts" lineNumbers=false
export const port = 4321;
```
````

For code in `.astro` files, use `<Highlights lineNumbers={true} />` or `<Highlights lineNumbers={false} />`.

## Highlight code in Astro components

Import `Highlights.astro` and use `is:raw` to write literal source code between the component's tags.

```astro
---
import Highlights from "@aaron212/astro-highlights/components/Highlights.astro";
---

<Highlights is:raw lang="ts">
const greeting = { text: "Hello, world!" };
</Highlights>
```

For dynamic source, pass `code={source}`. The `code` prop takes precedence over the slot, including when empty.

The component renders on the server and imports its stylesheet directly. It works without the Markdown integration and
with Astro's ClientRouter. Source code is escaped as text, including HTML tags.

The default language is plain text; unknown languages also fall back to plain text. The default themes are Pierre Light
and Pierre Dark. With the integration installed, the component inherits `themes`, `langAlias`, `lineNumbers`,
`copyButton`, `tokenizeMaxLineLength`, and `transformers`. Props take precedence over the corresponding integration
options. Pass `themes={{ light: githubLight, dark: githubDark }}` to override both themes using imports from
`@aaron212/astro-highlights/themes`.
Standard `<pre>` attributes, including `class`, `style`, and `aria-label`, are forwarded. Code blocks are keyboard-focusable
by default; pass `tabindex` to override this.

## Configure highlighting

Pass Zed-compatible theme objects, language aliases, or additional languages to skip:

```ts
import highlights from "@aaron212/astro-highlights";
import { githubDark, githubLight } from "@aaron212/astro-highlights/themes";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [
    highlights({
      themes: { light: githubLight, dark: githubDark },
      langAlias: { customjs: "javascript" },
      excludeLangs: ["diagram"],
      tokenizeMaxLineLength: 500,
    }),
  ],
});
```

The default themes are Pierre Light and Pierre Dark. When providing `themes`, include both `light` and `dark`.
Import bundled themes and the `Theme` and `ThemeFamily` types from `@aaron212/astro-highlights/themes`; you do not need to
install `@pierre/highlights` separately. This entry point also re-exports the upstream `cssVariables` theme and `toCSS()`
helper.

`excludeLangs` adds to the built-in `math` and `mermaid` exclusions and matches the original fence language before aliases.
Highlights supports built-in lexers and languages registered with `registerLanguages()` from `@pierre/highlights`.
Set `tokenizeMaxLineLength` to render lines at or above that length without syntax styles. The length is measured in
UTF-16 code units. Leave it unset or set it to `0` to disable the limit.

## Customize the rendered markup

Pass `transformers` to `highlights()` or `highlightsHast()` to edit the generated HAST. Import the
`HighlightsTransformer` type from either package entry point.

```ts
import highlights, { type HighlightsTransformer } from "@aaron212/astro-highlights";

const labelLines: HighlightsTransformer = {
  line(node, { parsedMeta }, lineNumber) {
    if (parsedMeta.markLines === true) node.properties.dataSourceLine = lineNumber;
  },
};

export default {
  integrations: [highlights({ transformers: [labelLines] })],
};
```

Hooks run from the innermost nodes outward in the order `span`, `line`, `code`, `pre`, and `root`. Each hook receives
the element and a shared context with the normalized `code`, resolved `lang`, raw `meta`, `parsedMeta`, and effective
`options`. Line hooks also receive the one-based line number. Edit nodes in place or return a replacement from the
`root` hook. Built-in hooks run before custom hooks of the same kind.

Markdown and MDX retain the original fence metadata for downstream HAST plugins. The Astro component supplies empty
metadata and exposes its `title` prop through the context.

The component inherits integration transformer functions during development and prerendering, when rendering runs in the
same process as Astro's config. A separately deployed SSR server receives the serializable integration options only.

## Set colors in a stylesheet

To set syntax colors in CSS, pass the `cssVariables` theme for both light and dark modes in `astro.config.ts`.

```ts
import highlights from "@aaron212/astro-highlights";
import { cssVariables } from "@aaron212/astro-highlights/themes";
import { defineConfig } from "astro/config";

const themes = { light: cssVariables, dark: cssVariables };

export default defineConfig({ integrations: [highlights({ themes })] });
```

Pass the same `themes` object to `highlightsHast({ themes })` when using Sätteri directly. For a standalone
`<Highlights />` component, import `cssVariables` in the `.astro` file and pass
`themes={{ light: cssVariables, dark: cssVariables }}`.

Import your palette stylesheet from a shared layout or site entry point. Set the properties on `:root` to apply them
site-wide, or on a wrapper to limit them to its code blocks. With `cssVariables`, tokens without a defined color inherit
the code block's foreground. Use `toCSS(theme)` to generate a full set of declarations from a bundled theme.

```css
:root {
  --hls-background: #f8fafc;
  --hls-foreground: #1e293b;
  --hls-keyword-declaration: #6d28d9;
  --hls-number: #9a3412;
  --astro-highlights-header-background: #e2e8f0;
}

@media (prefers-color-scheme: dark) {
  :root {
    --hls-background: #0f172a;
    --hls-foreground: #e2e8f0;
    --hls-keyword-declaration: #c4b5fd;
    --hls-number: #fdba74;
    --astro-highlights-header-background: #1e293b;
  }
}
```

The following properties work with any syntax theme and apply to Markdown and `<Highlights />` code blocks.
By default, borders and headers use colors derived from the active syntax theme.

| Property                                   | Controls                                              |
| ------------------------------------------ | ----------------------------------------------------- |
| `--astro-highlights-background`            | Code block and line-number gutter background          |
| `--astro-highlights-foreground`            | Base text and line-number color                       |
| `--astro-highlights-border`                | Code block border and header divider                  |
| `--astro-highlights-radius`                | Outer corner radius (defaults to `0.5rem`)            |
| `--astro-highlights-header-background`     | Header background                                     |
| `--astro-highlights-header-foreground`     | Filename and default copy control text and icon color |
| `--astro-highlights-copy-background`       | Copy button and feedback background                   |
| `--astro-highlights-copy-hover-background` | Copy button background on hover                       |
| `--astro-highlights-copy-foreground`       | Copy button icon and feedback text color              |
| `--astro-highlights-copy-border`           | Copy button and feedback border                       |

## Use with Sätteri directly

Add `highlightsHast()` to your Sätteri pipeline:

````ts
import { highlightsHast } from "@aaron212/astro-highlights/satteri";
import { markdownToHtml } from "satteri";

const result = await markdownToHtml("```ts\nconst answer = 42;\n```", {
  hastPlugins: [highlightsHast()],
});
````

Import the stylesheet in your site's entry point or layout:

```ts
import "@aaron212/astro-highlights/styles.css";
```

To enable the **Copy** button, import the clipboard script in your browser entry point.

```ts
import "@aaron212/astro-highlights/copy";
```

## Develop

Install the tools specified in `mise.toml` and the package dependencies:

```sh
mise install
mise exec -- pnpm install
```

Format, lint, and check types:

```sh
mise exec -- pnpm format
mise exec -- pnpm lint
mise exec -- pnpm check
```

Build JavaScript and type declarations into `dist/` before linking this package into another project:

```sh
mise exec -- pnpm build
```

## Release

The release workflow stages a public npm release when you push a `v*` tag. Configure npm trusted publishing for this
repository and its `npm` GitHub environment before releasing.

## License

MIT
