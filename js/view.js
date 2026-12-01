// Whole-game scaling. The UI is laid out on a virtual screen at least 1920x1080
// (it grows along whichever axis the window has extra room) and the page is scaled
// uniformly to the window, so nothing reflows or gets cut off at odd window sizes.
// Use View.rect(el) / View.x(clientX) instead of raw screen coordinates.
const View = (() => {
  const BW = 1920, BH = 1080;
  let k = 1, w = BW, h = BH;
  function fit() {
    const W = window.innerWidth || BW, H = window.innerHeight || BH;
    k = Math.min(W / BW, H / BH);
    w = W / k; h = H / k;
    const s = document.documentElement.style;
    s.setProperty("--k", k);
    s.setProperty("--W", w + "px"); s.setProperty("--H", h + "px");
    s.setProperty("--vw", w / 100 + "px"); s.setProperty("--vh", h / 100 + "px");
  }
  fit();
  window.addEventListener("resize", fit);
  const rect = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left / k, top: r.top / k, right: r.right / k, bottom: r.bottom / k, width: r.width / k, height: r.height / k };
  };
  return { fit, rect, x: (cx) => cx / k, y: (cy) => cy / k, get k() { return k; }, get w() { return w; }, get h() { return h; } };
})();
