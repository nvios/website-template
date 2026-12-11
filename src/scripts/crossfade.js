// Scroll crossfade: a section owns four fixed full-viewport layers that fade in as it scrolls into view,
// turning the whole screen from the light page into the dark ground (and back on the way out).
//   <section data-crossfade>
//     <div data-cf="light">  page-colour layer (fades in fastest)
//     <div data-cf="dark" data-nav-dark="false">  dark layer; flips data-nav-dark=true past 45%
//     <div data-cf="glow">   radial highlights
//     <div data-cf="particles" style="display:none">  starfield (fades in as t²)
// Same maths as the reference site: smoothstep of entry/exit progress, eased toward target.
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

document.querySelectorAll("[data-crossfade]").forEach((section) => {
  const layer = (n) => section.querySelector(`[data-cf="${n}"]`);
  const light = layer("light"), dark = layer("dark"), glow = layer("glow"), stars = layer("particles");
  if (!(light && dark && glow && stars)) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let top = 0, height = 1, vh = innerHeight, cur = -1, last = 0, raf = 0, visible = false, navDark = null, starsOn = null;

  const measure = () => { const r = section.getBoundingClientRect(); top = r.top + scrollY; height = r.height; vh = innerHeight; };
  const paint = (k) => {
    light.style.opacity = Math.min(1, k * 3).toFixed(3);
    dark.style.opacity = glow.style.opacity = k.toFixed(3);
    stars.style.opacity = (k * k).toFixed(3);
    const on = k > 0.005; if (on !== starsOn) { starsOn = on; stars.style.display = on ? "block" : "none"; }
    const nd = k > 0.45; if (nd !== navDark) { navDark = nd; dark.dataset.navDark = nd ? "true" : "false"; }
  };
  const target = () => {
    const enter = (scrollY + vh - top) / Math.max(1, vh * 0.85);
    const exit = (top + height - scrollY - vh * 0.25) / Math.max(1, vh * 0.55);
    return smooth(Math.min(enter, exit));
  };
  const tick = () => {
    raf = 0;
    if (document.hidden) { last = 0; return; }
    const now = performance.now(), dt = last ? Math.min(64, now - last) : 16.7; last = now;
    const t = target();
    cur = cur < 0 ? t : cur + (t - cur) * (1 - Math.exp(-dt / 90));
    if (Math.abs(t - cur) < 0.0015) cur = t;
    paint(reduced ? t : cur);
    if (visible && cur !== t) raf = requestAnimationFrame(tick);
  };
  const queue = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { measure(); queue(); } else { cur = 0; paint(0); } },
    { rootMargin: "25% 0px" }).observe(section);
  addEventListener("scroll", () => visible && queue(), { passive: true });
  addEventListener("resize", () => { measure(); queue(); }, { passive: true });
  measure(); cur = 0; paint(0);
});
