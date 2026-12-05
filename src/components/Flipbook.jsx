import { createContext, forwardRef, useContext, useEffect, useMemo, useRef, useState } from "react";
import HTMLFlipBook from "react-pageflip";
import { makeBook } from "../lib/book-pages.mjs";
import "./flipbook.css";

const mq = "(max-width: 760px)";
const Reading = createContext(0);
const artUrl = (art) => import.meta.env.BASE_URL + "art/graphite/" + art + ".webp";

function Paper({ page, index, visible, mobile }) {
  const {
    kind, plate, art, spread, panel, align, top, x, y, w, h, face, noArt, letterpress,
    title, text, lastLine, order, dark,
  } = page;
  const lines = text?.split("\n").length ?? 0;
  const cover = kind === "cover" || kind === "back";
  const isDense = lines >= 15;
  const imageFirst = (!spread && kind === "verse" && y <= 16) || letterpress;
  const shared = spread && !letterpress && !noArt;
  const showArt = !noArt && !(mobile && shared && panel === 1);
  const paperStyle = {
    "--poem-top": (top * 1.3869) + "cqw",
    "--art-x": x + "%",
    "--art-size": w + "cqw",
    "--art-head": Math.min(24,y * 1.3869) + "cqw",
    "--art-tail": Math.max(8,Math.min(25, (100-y) * 1.3869 - w * .84)) + "cqw",
    "--joined-band": h == null ? undefined : Math.min(41,h * .815) + "%",
    "--joined-shift": h == null ? undefined : Math.max(-8,Math.min(8,(x + (panel === 1 ? 100 : 0) - 28) / 2)) + "cqw",
  };
  const classes = [
    "editorial-paper", "editorial-paper--" + kind, index % 2 === 1 && "editorial-paper--left-leaf", shared && "editorial-paper--joined", dark && "editorial-paper--dark",
    panel === 1 && "editorial-paper--verso", letterpress && "editorial-paper--ink",
    imageFirst && "editorial-paper--art-first", noArt && "editorial-paper--no-art",
    order === 25 && "editorial-paper--title-poem",
  ].filter(Boolean).join(" ");

  return (
    <div className={classes} style={kind === "verse" ? paperStyle : undefined} aria-hidden={!visible}
      data-order={order} data-panel={panel}>
      {kind === "cover" && (
        <div className="editorial-cover">
          <p>Mèo Đen Không Ngủ</p>
          <p className="editorial-cover__title">Va vào<br/>lần yêu cuối</p>
        </div>
      )}
      {kind === "back" && <p className="editorial-colophon">Mèo Đen Không Ngủ</p>}
      {kind === "verse" && (
        <article className={"editorial-poem editorial-poem--" + align + (isDense ? " editorial-poem--dense" : "")}
          aria-label={title}>
          {panel === 0 && <h2 className={face ? "editorial-title--" + face : undefined}>
            {order === 25 ? <>Va vào<br/>lần yêu cuối</> : title}
          </h2>}
          <div className="editorial-verse">{text}</div>
          {lastLine && <p className="editorial-punch">{lastLine}</p>}
        </article>
      )}
      {showArt && <div className="editorial-art-frame">
        <img src={artUrl(art)} className="editorial-art" draggable={false} decoding="async"
          alt={spread && panel === 1 && !letterpress && !mobile ? "" : plate[1]}/>
      </div>}
      {!cover && <span className="editorial-folio" aria-hidden="true">{index}</span>}
    </div>
  );
}

const Leaf = forwardRef(function Leaf({ page, index, last }, ref) {
  const current = useContext(Reading);
  const visible = index === current || (current % 2 === 1 && index === current + 1);
  return (
    <div ref={ref} className="editorial-leaf" data-density={index === 0 || index === last ? "hard" : "soft"}>
      {Math.abs(index - current) <= 4 && <Paper page={page} index={index} visible={visible}/>}
    </div>
  );
});

export default function FlipBook({ poems }) {
  const { pages, chapters } = useMemo(() => makeBook(poems), [poems]);
  const last = pages.length - 1;
  const leaves = useMemo(() => pages.map((page, index) => (
    <Leaf key={page.key} page={page} index={index} last={last}/>
  )), [pages, last]);
  const [mobile, setMobile] = useState(() => window.matchMedia(mq).matches);
  const [current, setCurrent] = useState(0);
  const [ready, setReady] = useState(false);
  const [target, setTarget] = useState(0);
  const book = useRef(null);
  const stage = useRef(null);
  const startPage = useRef(0);

  useEffect(() => {
    const media = window.matchMedia(mq);
    function resize() {
      setReady(false);
      setMobile(media.matches);
    }
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);

  function show(index, scroll = false) {
    const n = Math.min(last, Math.max(0, index));
    startPage.current = n;
    setCurrent(n);
    if (scroll && stage.current && stage.current.getBoundingClientRect().top < 0) {
      stage.current.scrollIntoView({ block:"start" });
    }
  }

  function go(n) {
    setTarget(n);
    if (mobile) show(n, true);
    else book.current?.pageFlip()?.turnToPage(n);
  }

  function turn(direction) {
    setTarget(null);
    if (mobile) {
      show(current + direction, true);
      return;
    }
    const engine = book.current?.pageFlip();
    if (!engine) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (direction > 0) engine.turnToNextPage();
      else engine.turnToPrevPage();
    } else if (direction > 0) engine.flipNext("top");
    else engine.flipPrev("top");
  }

  function onKeyDown(event) {
    if (!(mobile || ready) || event.target.closest("select,input,textarea") || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      turn(event.key === "ArrowRight" ? 1 : -1);
    }
  }

  const isPair = !mobile && current % 2 === 1 && current + 1 < last;
  const position = current === 0 ? "Bìa trước" : current === last ? "Bìa sau"
    : (isPair ? current + "–" + (current + 1) : current) + " / " + (last - 1);
  const chapter = chapters.findLast((item) => item.index <= current);
  const chosen = target === current || (isPair && target === current + 1);
  const nav = (footer = false) => (
    <nav className={"editorial-nav" + (footer ? " editorial-nav--bottom" : "")}
      aria-label={footer ? "Điều hướng cuối trang" : "Điều hướng sách"}>
      <button type="button" disabled={!(mobile || ready) || current === 0} onClick={() => turn(-1)}
        aria-label="Trang trước">Trước</button>
      <span className="editorial-position" aria-live={footer ? undefined : "polite"}>{position}</span>
      <button type="button" disabled={!(mobile || ready) || current === last} onClick={() => turn(1)}
        aria-label="Trang tiếp theo">Tiếp</button>
      {!footer && <label>
        <span className="editorial-sr">Mục lục</span>
        <select disabled={!(mobile || ready)} value={chosen ? target : current === last ? last : chapter?.index ?? 0}
          onChange={(e) => go(Number(e.target.value))}>
          <option value={0}>Mục lục · Bìa trước</option>
          {chapters.map(({ id, index, title }) => <option key={id} value={index}>{title}</option>)}
          <option value={last}>Bìa sau</option>
        </select>
      </label>}
    </nav>
  );

  return (
    <section className="editorial-book" data-edition="giay-den" aria-labelledby="editorial-book-title" onKeyDown={onKeyDown}>
      <h1 id="editorial-book-title">Va vào lần yêu cuối</h1>
      {nav()}
      <div className={"editorial-stage" + (mobile ? " editorial-stage--mobile" : "")} ref={stage}
        tabIndex={0} aria-label="Sách lật. Dùng phím mũi tên để chuyển trang.">
        {mobile ? <Paper key={current} page={pages[current]} index={current} visible mobile/> : (
          <Reading.Provider value={current}>
            <HTMLFlipBook ref={book} className="editorial-volume" width={460} height={638} size="stretch"
              minWidth={335} maxWidth={460} minHeight={465} maxHeight={638} showCover usePortrait={false}
              startPage={startPage.current} flippingTime={575} maxShadowOpacity={0.19} mobileScrollSupport={false}
              onInit={({ object }) => { show(object.getCurrentPageIndex()); setReady(true); }}
              onFlip={({ data }) => show(data)}>
              {leaves}
            </HTMLFlipBook>
          </Reading.Provider>
        )}
      </div>
      {mobile && nav(true)}
    </section>
  );
}
