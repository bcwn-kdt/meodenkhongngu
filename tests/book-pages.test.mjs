import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { makeBook, readVerse } from "../src/lib/book-pages.mjs";

const files = readdirSync(new URL("../src/content/poems/", import.meta.url)).filter((name) => /^\d+-.*\.md$/.test(name));
const poems = files.map((file) => {
  const src = readFileSync(new URL("../src/content/poems/"+file, import.meta.url),"utf8");
  const [, meta, body] = src.split(/^---\r?$/m);
  return { id:file, title:meta.match(/^title: "(.*)"$/m)[1], order:Number(meta.match(/^order: (\d+)$/m)[1]), body };
}).sort((a,b) => a.order-b.order);
const { pages, chapters } = makeBook(poems);

test("all 54 poems are present in manuscript order with exact text", () => {
  assert.equal(chapters.length, 54);
  assert.deepEqual(chapters.map((chapter) => chapter.id), poems.map((poem) => poem.id));
  for (const [i, { index }] of chapters.entries()) {
    const page = pages[index];
    assert.equal(page.title, poems[i].title);
    const next = pages[index+1];
    const text = page.spread
      ? page.text + page.separator + next.text + (next.lastLine ? "\n\n" + next.lastLine : "")
      : page.text;
    assert.equal(text, readVerse(poems[i].body), page.title);
  }
});

test("pair alignment, exact drawing continuity, and local assets", () => {
  assert.equal(pages[0].kind,"cover");
  assert.equal(pages.at(-1).kind,"back");
  assert.equal(pages.length % 2,0);
  assert.equal(pages.filter((p) => p.spread && p.panel === 0).length,22);
  assert.ok(pages[0].dark && pages.at(-1).dark);
  assert.ok(pages.filter((p) => p.dark && p.kind === "verse").length >= 8);
  assert.ok(pages.slice(1,-1).every((page) => page.kind === "verse" && page.text.trim().length));
  for (const [i,page] of pages.entries()) {
    if (!page.noArt) assert.ok(existsSync(new URL("../public/art/graphite/"+page.art+".webp",import.meta.url)));
    if (page.spread && page.panel === 0) {
      assert.equal(i % 2,1);
      const next = pages[i+1];
      assert.equal(next.order,page.order);
      assert.equal(next.panel,1);
      if (!page.noArt) {
        assert.equal(next.art,page.art);
        assert.equal(page.x - next.x,100);
        assert.deepEqual([next.y,next.w,next.h],[page.y,page.w,page.h]);
      }
    }
  }
});
