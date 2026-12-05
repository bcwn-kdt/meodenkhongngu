import { cover, endpaper, plates } from "./book-art.mjs";

// Manuscript order. Each pair of positions is relative to a single sheet.
const single = {
  // align, text top, art left, art top, art width, optional title style
  1:["L",14,28,58,64], 2:["C",49,27,11,46,"italic"],
  3:["R",19,5,52,41], 4:["L",18,51,48,41],
  5:["L",28,59,11,31], 6:["C",38,35,67,30,"italic"],
  7:["R",51,9,12,53], 8:["L",10,51,71,41],
  9:["C",23,26,59,48], 10:["R",45,9,13,41,"italic"],
  11:["L",32,54,57,40], 12:["C",47,32,11,36],
  13:["R",34,7,60,41,"italic"], 14:["C",42,36,15,28],
  15:["C",36,19,61,62,"italic"], 16:["L",20,47,45,43],
  17:["R",26,7,57,55,"italic"], 18:["R",14,9,56,46],
  19:["C",53,30,12,40], 20:["L",13,24,56,69],
  21:["C",28,38,60,24], 22:["R",20,8,58,44],
  23:["L",40,49,13,42,"italic"], 26:["C",33,31,62,38],
  27:["R",16,9,56,60], 28:["L",48,43,13,49],
  29:["C",12,35,69,30], 30:["L",19,35,59,58],
  34:["L",15,48,62,45], 35:["R",18,9,59,49],
  36:["C",20,26,57,48,"italic"], 37:["L",47,49,11,44],
  40:["R",12,8,67,41], 48:["L",31,52,12,40],
  50:["C",42,32,11,36], 51:["R",19,9,57,54],
  52:["L",15,37,59,53], 54:["C",27,33,62,34,"italic"],
};

// Stanza to turn on (index of the first stanza at right), then compositions
// on the two leaves. A shared drawing has the same scale and y-position at
// the seam; its x-coordinate shifts by exactly one leaf.
const double = {
  // split, align left, top left, align right, top right, art left, top, width, height
  24:[1,"C",18,"L",15,19,55,162,46],
  25:[2,"L",12,"L",38,39,51,132,55],
  31:[4,"R",13,"L",33,33,55,130,48],
  32:[1,"L",20,"L",10,35,55,141,47],
  33:[2,"R",12,"L",36,24,58,139,40],
  38:[2,"L",11,"R",23,47,54,112,49],
  39:[2,"L",9,"R",48,20,58,138,40],
  41:[1,"L",15,"R",28,34,54,148,47],
  42:[3,"R",14,"L",32,21,55,142,46],
  43:[2,"C",12,"L",32,33,53,135,43],
  44:[4,"L",8,"L",15,24,68,146,28],
  45:[5,"L",8,"L",15,29,71,138,28],
  46:[4,"L",8,"R",23,33,66,135,33],
  47:[4,"L",14,"L",54,16,8,68,39],
  49:[1,"R",17,"L",30,26,58,143,40],
  53:[2,"R",13,"L",24,22,57,157,43],
};

export function readVerse(body) {
  const block = body.trim().match(/^<pre\b[^>]*>([\s\S]*)<\/pre>$/);
  if (!block) return body.trim();
  const entities = { amp: "&", lt: "<", gt: ">" };
  return block[1].replace(/&(amp|lt|gt);/g, (_, entity) => entities[entity]);
}

export function splitVerse(verse, stanza) {
  const boundaries = [...verse.matchAll(/\n{2,}(?=\S|[^\S\n]+\S)/g)];
  const chosen = stanza ? boundaries[stanza - 1] : boundaries.reduce((best, item) =>
    !best || Math.abs(item.index - verse.length / 2) < Math.abs(best.index - verse.length / 2) ? item : best, null);
  if (chosen) {
    return [verse.slice(0, chosen.index), verse.slice(chosen.index + chosen[0].length), chosen[0]];
  }
  const lines = verse.split("\n");
  const i = Math.ceil(lines.length / 2);
  return [lines.slice(0, i).join("\n"), lines.slice(i).join("\n"), "\n"];
}

const flyleaves = [endpaper, ["C","Lá xô thơm"], ["C","Hai viên sỏi"], ["C","Một chiếc lông vũ"],
  ["C","Viên sỏi có vân"], ["C","Một nhánh cây khô"]];

export function makeBook(poems) {
  let flyleafIndex = 0;
  const pause = (key) => {
    const i = flyleafIndex++ % flyleaves.length;
    return { key, kind:"flyleaf", plate:flyleaves[i], art:61+i };
  };
  const pages = [{ key:"cover", kind:"cover", plate:cover, art:60 }];
  const chapters = [];
  for (const poem of poems) {
    const { id, order, title } = poem;
    const verse = readVerse(poem.body);
    const plate = plates[order - 1] ?? endpaper;
    const art = plate === endpaper ? 61 : order;
    const base = { kind:"verse", title, order, plate, art };
    const isDouble = Boolean(double[order] || verse.split("\n").length > 17);
    if (isDouble && pages.length % 2 === 0) pages.push(pause("flyleaf-" + id));
    chapters.push({ id, title, index:pages.length });
    if (!isDouble) {
      const [align, top, x, y, w, face] = single[order] ?? [plate[0],22,24,57,51];
      pages.push({ ...base, key:id, panel:0, text:verse, align, top, x, y, w, face });
      continue;
    }
    const [split, a0, t0, a1, t1, x, y, w, h] = double[order] ?? [null,"L",10,"L",16,29,65,138,34];
    const [left, right, separator] = splitVerse(verse, split);
    const letterpress = order === 47;
    const [text, lastLine] = letterpress
      ? [right.slice(0, right.lastIndexOf("\n\n")), right.slice(right.lastIndexOf("\n\n") + 2)]
      : [right, null];
    pages.push({ ...base, key:id+"-0", spread:true, panel:0, text:left, align:a0, top:t0,
      x, y, w, h, separator, noArt:letterpress });
    pages.push({ ...base, key:id+"-1", spread:true, panel:1, text, lastLine, align:a1, top:t1,
      x:letterpress ? x : x-100, y, w, h, letterpress });
  }
  if (pages.length % 2 === 0) pages.push(pause("endpaper"));
  pages.push({ key:"back", kind:"back", plate:["C","Một chiếc phao ở đường chân trời"], art:67 });
  return { pages, chapters };
}
