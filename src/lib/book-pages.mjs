import { cover, endpaper, plates } from "./book-art.mjs";

const spreads = new Set([24, 25, 31, 32, 33, 38, 39, 41, 42, 43, 44, 45, 46, 47, 49, 53]);

export function readVerse(body) {
  const block = body.trim().match(/^<pre\b[^>]*>([\s\S]*)<\/pre>$/);
  if (!block) return body.trim();
  const entities = { amp: "&", lt: "<", gt: ">" };
  return block[1].replace(/&(amp|lt|gt);/g, (_, entity) => entities[entity]);
}

function splitVerse(verse) {
  const lines = verse.split("\n");
  const middle = lines.length / 2;
  const candidates = lines.flatMap((line, index) => (
    line !== "" && lines[index - 1] === "" && Math.abs(index - middle) <= middle * .30 ? [index] : []
  ));
  const split = candidates.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0] ?? Math.ceil(middle);
  return [lines.slice(0, split).join("\n"), lines.slice(split).join("\n")];
}

const flyleaves = [endpaper, ["C", "Lá xô thơm"], ["C", "Hai viên sỏi"], ["C", "Một chiếc lông vũ"], ["C", "Viên sỏi có vân"], ["C", "Một nhánh cây khô"]];

export function makeBook(poems) {
  let flyleafIndex = 0;

  const pages = [{ key: "cover", kind: "cover", plate: cover, art: 60 }];
  const chapters = [];
  for (const poem of poems) {
    const verse = readVerse(poem.body);
    const plate = plates[poem.order - 1] ?? endpaper;
    const spread = spreads.has(poem.order) || verse.split("\n").length > 17;
    // Hard cover is 0. Spreads start on odd-numbered leaves.
    if (spread && pages.length % 2 === 0) {
      pages.push({ key: "flyleaf-" + poem.id, kind: "flyleaf", plate: flyleaves[flyleafIndex], art: 61 + flyleafIndex++ });
    }
    chapters.push({ id: poem.id, title: poem.title, index: pages.length });
    (spread ? splitVerse(verse) : [verse]).forEach((text, panel) => {
      pages.push({ key: poem.id + "-" + panel, kind: "verse", title: poem.title,
        plate, art: plate === endpaper ? 61 : poem.order, spread, panel, text });
    });
  }
  if (pages.length % 2 === 0) {
    pages.push({ key: "endpaper", kind: "flyleaf", plate: flyleaves[flyleafIndex], art: 61 + flyleafIndex });
  }
  pages.push({ key: "back", kind: "back", plate: ["C", "Một chiếc phao ở đường chân trời"], art: 67 });
  return { pages, chapters };
}
