// Sticky table of contents: [data-toc] buttons map 1:1 to [data-toc-section] elements.
const buttons = [...document.querySelectorAll("[data-toc] button")];
// Sections are either explicit [data-toc-section] elements (1:1 with buttons) or, for markdown articles,
// headings looked up by each button's data-target id.
const sections = [...document.querySelectorAll("[data-toc-section]")];
if (!sections.length) buttons.forEach((b) => { const el = document.getElementById(b.dataset.target || ""); if (el) sections.push(el); });
if (buttons.length && sections.length) {
  const setActive = (i) => buttons.forEach((b, j) => (b.dataset.active = String(i === j)));
  setActive(0);
  buttons.forEach((b, i) => b.addEventListener("click", () => sections[i]?.scrollIntoView({ behavior: "smooth" })));
  const io = new IntersectionObserver(
    (es) => es.forEach((e) => e.isIntersecting && setActive(sections.indexOf(e.target))),
    { rootMargin: "-30% 0px -60% 0px" },
  );
  sections.forEach((s) => io.observe(s));
}
