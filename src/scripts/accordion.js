// Accordion: [data-accordion] > button[aria-expanded] + [data-panel]. Animation is CSS (grid-rows).
document.querySelectorAll("[data-accordion-item]").forEach((item) => {
  const btn = item.querySelector("button[aria-expanded]");
  const panel = item.querySelector("[data-panel]");
  panel.inert = true;
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    item.dataset.open = String(open);
    panel.inert = !open;
  });
});
