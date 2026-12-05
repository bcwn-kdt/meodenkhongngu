import { createContext, forwardRef, useContext, useEffect, useMemo, useRef, useState } from "react";
import HTMLFlipBook from "react-pageflip";
import { drawPencil } from "../lib/book-art.mjs";
import { makeBook } from "../lib/book-pages.mjs";
import "./flipbook.css";

const ReadingPosition = createContext({ current: 0, mobile: false });
const mobileQuery = "(max-width: 760px)";

function Pencil({ page }) {
  const [image, setImage] = useState("");
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 550;
    canvas.height = 813;
    drawPencil(canvas, page.plate, page.seed, page.panel ?? 0, page.spread);
    // PageFlip clones the leaf during a turn. An image preserves the drawing in the clone.
    setImage(canvas.toDataURL());
  }, [page]);
  return image && <img className="pencil-book__art" src={image} alt={page.plate[1]} draggable={false} />;
}

const Leaf = forwardRef(function Leaf({ page, index, last }, ref) {
  const { current, mobile } = useContext(ReadingPosition);
  const visible = index === current || (!mobile && current % 2 === 1 && index === current + 1);
  const cover = index === 0 || index === last;
  const lineCount = page.text?.split("\n").length ?? 0;
  const rhythm = !page.spread && lineCount <= 6 ? " pencil-book__poem--brief"
    : !page.spread && lineCount <= 9 ? " pencil-book__poem--short" : "";
  const dense = lineCount >= 16;
  return (
    <div ref={ref} data-density={cover ? "hard" : "soft"}
      className={"pencil-book__leaf pencil-book__leaf--" + page.kind}>
      <div className="pencil-book__paper" aria-hidden={!visible}>
        {Math.abs(index - current) <= 5 && <Pencil page={page} />}
        {page.kind === "cover" && (
          <div className="pencil-book__cover-copy">
            <p>Mèo Đen Không Ngủ</p>
            <p className="pencil-book__cover-title">Va vào<br />lần yêu cuối</p>
          </div>
        )}
        {page.kind === "verse" && (
          <article className={"pencil-book__poem pencil-book__poem--" + page.plate[0] + rhythm} aria-label={page.title}>
            {page.panel === 0 && <h2>{page.title}</h2>}
            <div className={dense ? "pencil-book__verse pencil-book__verse--dense" : "pencil-book__verse"}>{page.text}</div>
          </article>
        )}
        {!cover && <span className="pencil-book__folio" aria-hidden="true">{index}</span>}
      </div>
    </div>
  );
});

export default function FlipBook({ poems }) {
  const { pages, chapters } = useMemo(() => makeBook(poems), [poems]);
  const last = pages.length - 1;
  const leaves = useMemo(() => pages.map((page, index) => (
    <Leaf key={page.key} page={page} index={index} last={last} />
  )), [pages, last]);
  const [mobile, setMobile] = useState(() => window.matchMedia(mobileQuery).matches);
  const [current, setCurrent] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [ready, setReady] = useState(false);
  const book = useRef(null);
  const initialPage = useRef(0);

  useEffect(() => {
    const media = window.matchMedia(mobileQuery);
    function resize() {
      initialPage.current = book.current?.pageFlip()?.getCurrentPageIndex() ?? 0;
      setReady(false);
      setMobile(media.matches);
    }
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);

  function go(index) {
    book.current?.pageFlip()?.turnToPage(index);
    setChosen(index);
  }

  function flip(direction) {
    const engine = book.current?.pageFlip();
    if (!engine) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (direction > 0) engine.turnToNextPage();
      else engine.turnToPrevPage();
    } else if (direction > 0) engine.flipNext("top");
    else engine.flipPrev("top");
  }

  function onKeyDown(event) {
    if (!ready || event.target.closest("select, input, textarea") || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      flip(event.key === "ArrowRight" ? 1 : -1);
    }
  }

  const double = !mobile && current % 2 === 1 && current + 1 < last;
  const position = current === 0 ? "Bìa trước" : current === last ? "Bìa sau"
    : "Trang " + (double ? current + "–" + (current + 1) : current) + " / " + (last - 1);
  const chapter = chapters.findLast((item) => item.index <= current);
  const chosenIsVisible = chosen === current || (double && chosen === current + 1);

  return (
    <section className="pencil-book" aria-labelledby="pencil-book-title" onKeyDown={onKeyDown}>
      <h1 id="pencil-book-title">Va vào lần yêu cuối</h1>
      <nav className="pencil-book__controls" aria-label="Điều hướng sách">
        <button type="button" disabled={!ready || current === 0} onClick={() => flip(-1)} aria-label="Trang trước">←</button>
        <span role="status">{position}</span>
        <button type="button" disabled={!ready || current === last} onClick={() => flip(1)} aria-label="Trang tiếp theo">→</button>
        <label>
          <span>Mục lục</span>
          <select disabled={!ready} value={chosenIsVisible ? chosen : current === last ? last : chapter?.index ?? 0}
            onChange={(event) => go(Number(event.target.value))}>
            <option value={0}>Bìa trước</option>
            {chapters.map((item) => <option key={item.id} value={item.index}>{item.title}</option>)}
            <option value={last}>Bìa sau</option>
          </select>
        </label>
      </nav>
      <div className="pencil-book__stage" tabIndex={0} aria-label="Sách lật. Dùng phím mũi tên để chuyển trang.">
        <ReadingPosition.Provider value={{ current, mobile }}>
          <HTMLFlipBook
            key={mobile ? "portrait" : "landscape"}
            ref={book}
            className="pencil-book__volume"
            width={440}
            height={650}
            size="stretch"
            minWidth={250}
            maxWidth={440}
            minHeight={369}
            maxHeight={650}
            showCover
            usePortrait={mobile}
            startPage={initialPage.current}
            flippingTime={650}
            maxShadowOpacity={0.22}
            mobileScrollSupport={false}
            onInit={({ object }) => {
              setCurrent(object.getCurrentPageIndex());
              setReady(true);
            }}
            onFlip={({ data }) => {
              setCurrent(data);
              setChosen(null);
            }}
          >
            {leaves}
          </HTMLFlipBook>
        </ReadingPosition.Provider>
      </div>
    </section>
  );
}
