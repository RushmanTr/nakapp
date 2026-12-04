// Yatay kaydırma algılayıcı: sağa kaydırınca onSwipe(true), sola kaydırınca onSwipe(false).
// Yana kayabilen tablolar ve form alanları üzerinde, normal kaydırma/yazı seçimi bozulmaz.
const MIN_X = 60;
const MAX_MS = 700;

export function attachSwipe(doc, onSwipe) {
  let start = null;

  const onStart = (e) => {
    start = null;
    if (e.touches.length !== 1) return;
    let el = e.target.nodeType === 1 ? e.target : e.target.parentElement;
    if (el && el.closest("input, textarea, select")) return;
    let canRight = true;
    let canLeft = true;
    for (; el; el = el.parentElement) {
      if (el.scrollWidth <= el.clientWidth + 1) continue;
      const ox = el.ownerDocument.defaultView.getComputedStyle(el).overflowX;
      if (ox !== "auto" && ox !== "scroll") continue;
      if (el.scrollLeft > 0) canRight = false;
      if (el.scrollLeft < el.scrollWidth - el.clientWidth - 1) canLeft = false;
    }
    const t = e.touches[0];
    start = { x: t.screenX, y: t.screenY, at: Date.now(), canRight, canLeft };
  };

  const onEnd = (e) => {
    if (!start) return;
    const s = start;
    start = null;
    const t = e.changedTouches[0];
    const dx = t.screenX - s.x;
    const dy = t.screenY - s.y;
    if (Date.now() - s.at > MAX_MS || Math.abs(dx) < MIN_X || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx > 0 ? s.canRight : s.canLeft) onSwipe(dx > 0);
  };

  const onCancel = () => { start = null; };
  const opts = { passive: true };
  doc.addEventListener("touchstart", onStart, opts);
  doc.addEventListener("touchend", onEnd, opts);
  doc.addEventListener("touchcancel", onCancel, opts);
  return () => {
    doc.removeEventListener("touchstart", onStart, opts);
    doc.removeEventListener("touchend", onEnd, opts);
    doc.removeEventListener("touchcancel", onCancel, opts);
  };
}
