import { readFileSync } from "node:fs";
import { build } from "vite";
import { assert, expect, it } from "vitest";
import { LEVELS } from "./levels/index";

const result = await build({ build: { write: false }, logLevel: "error" });
assert("output" in result);
const { output } = result;
const base = "https://doctorlai.github.io/sokoban-web/";

it("builds linked, self-canonical pages with localized HTML before JavaScript runs", () => {
  const pages = [
    { lang: "en", path: "", game: "Sokoban", text: "Play Solution" },
    { lang: "zh-CN", path: "zh/", game: "推箱子", text: "演示解法" },
    { lang: "en", path: "docs/", game: "Sokoban", text: "Avoid getting stuck" },
    { lang: "zh-CN", path: "zh/docs/", game: "推箱子", text: "避免卡死" },
  ];
  for (const { lang, path, game, text } of pages) {
    const file = `${path}index.html`;
    const asset = output.find((item) => item.fileName === file);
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
    expect(body).toContain(`>${text}</`);

    const links = Array.from(
      body.matchAll(/<a [^>]*?href="([^"]+)"/g),
      (match) => new URL(match[1], base + path),
    );
    const targets = links.map((link) => link.origin + link.pathname);
    const translations = pages.filter(
      (page) => page.path.replace("zh/", "") === path.replace("zh/", ""),
    );
    for (const alternate of translations) {
      expect(head).toContain(
        `<link rel="alternate" hreflang="${alternate.lang}" href="${base}${alternate.path}"`,
      );
      if (alternate.lang !== lang) {
        expect(targets).toContain(base + alternate.path);
      }
    }
    expect(targets).toContain(
      "https://github.com/doctorlai/sokoban-web/blob/main/PRIVACY.md",
    );
    for (const link of links.filter(({ href }) => href.startsWith(base))) {
      const target = link.origin + link.pathname;
      expect(pages.map((page) => base + page.path)).toContain(target);
      const level = link.searchParams.get("level");
      if (level) expect(LEVELS.map(({ id }) => id)).toContain(level);
    }
  }
});

it("lists every built page in the sitemap", () => {
  const sitemap = readFileSync("public/sitemap.xml", "utf8");
  const listed = Array.from(
    sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),
    (match) => match[1],
  );
  const built = output
    .filter(({ fileName }) => fileName.endsWith(".html"))
    .map(({ fileName }) => base + fileName.replace("index.html", ""));
  expect(listed.sort()).toEqual(built.sort());
});
