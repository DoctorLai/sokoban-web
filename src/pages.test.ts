import { build } from "vite";
import { assert, expect, it } from "vitest";

it("builds linked, self-canonical pages with localized HTML before JavaScript runs", async () => {
  const result = await build({ build: { write: false }, logLevel: "error" });
  assert("output" in result);

  const base = "https://doctorlai.github.io/sokoban-web/";
  const pages = [
    { lang: "en", path: "", game: "Sokoban", play: "Play Solution" },
    { lang: "zh-CN", path: "zh/", game: "推箱子", play: "演示解法" },
  ];
  for (const { lang, path, game, play } of pages) {
    const file = `${path}index.html`;
    const asset = result.output.find((item) => item.fileName === file);
    assert(asset?.type === "asset", `Missing ${file}`);
    const [head, body] = asset.source
      .toString()
      .replace(/\s+/g, " ")
      .split("</head>");

    expect(head).toContain(`<html lang="${lang}">`);
    expect(head).toMatch(
      new RegExp(`<meta name="description" content="[^"]*${game}`),
    );
    const keywords = head.match(/<meta name="keywords" content="([^"]+)"/);
    expect(keywords?.[1].split(/,\s*/)).toContain(game);
    const canonicals = head.matchAll(/<link rel="canonical" href="([^"]+)"/g);
    expect(Array.from(canonicals, (match) => match[1])).toEqual([base + path]);
    for (const alternate of pages) {
      expect(head).toContain(
        `<link rel="alternate" hreflang="${alternate.lang}" href="${base}${alternate.path}"`,
      );
    }
    expect(body).toContain(`>${play}</button>`);
    const link = body.match(/id="languageLink" href="([^"]+)"/);
    assert(link);
    expect(new URL(link[1], base + path).href).toBe(base + (path ? "" : "zh/"));
  }
});
