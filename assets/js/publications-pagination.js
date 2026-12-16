/* Publications: independent browsing and unified search pagination. */
function initializePublicationsPagination() {
  const container = document.querySelector("[data-publications-pagination]");
  if (!container || container.dataset.searchInitialized === "true") return;

  const form = container.querySelector("[data-publication-search-form]");
  const input = container.querySelector("[data-publication-search-input]");
  const field = container.querySelector("[data-publication-search-field]");
  const clear = container.querySelector("[data-publication-search-clear]");
  const summary = container.querySelector("[data-publication-search-summary]");
  const empty = container.querySelector("[data-publication-search-empty]");
  const searchNav = container.querySelector("[data-publication-search-nav]");
  if (!form || !input || !field || !clear || !summary || !empty || !searchNav) return;

  container.dataset.searchInitialized = "true";
  const perPage = Math.max(1, Number(container.dataset.perPage) || 5);
  const normalize = (value) =>
    String(value || "")
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[.'’]/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();

  const read = (item, selector) => normalize(item.querySelector(selector)?.textContent);
  const groups = Array.from(container.querySelectorAll(":scope > .publication-section")).map((section) => {
    const items = Array.from(section.querySelectorAll("ol.bibliography > li"));
    const prefix = section.dataset.publicationPrefix || "R";
    const nav = section.querySelector("[data-publications-pagination-nav]");
    const entries = items.map((item, index) => {
      // Keep the original publication numbers even when filtered.
      const number = prefix === "R" ? index + 1 : items.length - index;
      item.dataset.publicationLabel = `[${prefix}.${number}]`;
      return {
        item,
        title: read(item, ".title"),
        author: read(item, ".author"),
        venue: Array.from(item.querySelectorAll(".periodical"))
          .map((element) => normalize(element.textContent))
          .join(" "),
        year: read(item, ".publication-year"),
      };
    });
    return { section, nav, entries, page: 1 };
  });
  const entries = groups.flatMap((group) => group.entries);
  let searchPage = 1;
  let searching = false;

  function visiblePages(page, total) {
    if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
    if (page <= 4) return [1, 2, 3, 4, 5, "ellipsis", total];
    if (page >= total - 3) return [1, "ellipsis", total - 4, total - 3, total - 2, total - 1, total];
    return [1, "ellipsis", page - 1, page, page + 1, "ellipsis", total];
  }

  function setVisible(entry, visible) {
    entry.item.classList.toggle("publication-page-hidden", !visible);
  }

  function renderPager(nav, page, total, onPage) {
    if (!nav) return;
    nav.replaceChildren();
    nav.hidden = total <= 1;
    if (nav.hidden) return;

    function addButton(text, target, label, arrow = false, disabled = false) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = arrow ? "publications-pagination-arrow" : "publications-pagination-button";
      button.textContent = text;
      button.disabled = disabled;
      button.setAttribute("aria-label", label);
      if (!arrow) {
        button.dataset.page = String(target);
        if (target === page) {
          button.classList.add("active");
          button.setAttribute("aria-current", "page");
        }
      }
      button.addEventListener("click", (event) => {
        onPage(target);
        if (event.detail === 0) nav.querySelector(`[data-page="${target}"]`)?.focus({ preventScroll: true });
      });
      nav.appendChild(button);
    }

    addButton("‹", page - 1, "Previous page", true, page === 1);
    visiblePages(page, total).forEach((value) => {
      if (value === "ellipsis") {
        const span = document.createElement("span");
        span.className = "publications-pagination-ellipsis";
        span.textContent = "…";
        span.setAttribute("aria-hidden", "true");
        nav.appendChild(span);
      } else {
        addButton(String(value), value, `Page ${value}`);
      }
    });
    addButton("›", page + 1, "Next page", true, page === total);
  }

  function renderBrowseGroup(group, requestedPage = group.page, scroll = false) {
    group.section.hidden = false;
    if (!group.nav) {
      group.entries.forEach((entry) => setVisible(entry, true));
      return;
    }
    const total = Math.max(1, Math.ceil(group.entries.length / perPage));
    group.page = Math.max(1, Math.min(requestedPage, total));
    const start = (group.page - 1) * perPage;
    group.entries.forEach((entry, index) => setVisible(entry, index >= start && index < start + perPage));
    renderPager(group.nav, group.page, total, (page) => renderBrowseGroup(group, page, true));
    if (scroll) group.section.querySelector("h2")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderBrowse() {
    const wasSearching = searching;
    searching = false;
    container.classList.remove("is-searching");
    summary.hidden = true;
    empty.hidden = true;
    searchNav.hidden = true;
    searchNav.replaceChildren();
    groups.forEach((group) => renderBrowseGroup(group));
    // Existing pagination-stability.js remeasures on resize. Restore its
    // normal measurements if the viewport changed while groups were hidden.
    if (wasSearching) window.dispatchEvent(new Event("resize"));
  }

  function matches(entry, tokens) {
    const fields = field.value === "all" ? [entry.title, entry.author, entry.venue, entry.year] : [entry[field.value] || ""];
    return tokens.every((token) => fields.some((value) => value.includes(token)));
  }

  function renderSearch(tokens, requestedPage = 1) {
    searching = true;
    container.classList.add("is-searching");
    const results = entries.filter((entry) => matches(entry, tokens));
    const total = Math.max(1, Math.ceil(results.length / perPage));
    searchPage = Math.max(1, Math.min(requestedPage, total));
    const start = (searchPage - 1) * perPage;
    const shown = new Set(results.slice(start, start + perPage));

    groups.forEach((group) => {
      if (group.nav) group.nav.hidden = true;
      group.entries.forEach((entry) => setVisible(entry, shown.has(entry)));
      group.section.hidden = !group.entries.some((entry) => shown.has(entry));
    });

    const count = results.length;
    summary.hidden = false;
    summary.textContent = `${count} publication${count === 1 ? "" : "s"} found${count > perPage ? ` · Showing ${start + 1}–${Math.min(start + perPage, count)}` : ""}`;
    empty.hidden = count !== 0;
    renderPager(searchNav, searchPage, total, (page) => renderSearch(tokens, page));
  }

  function update() {
    const query = normalize(input.value);
    clear.disabled = input.value.length === 0;
    if (!query) {
      renderBrowse();
      return;
    }
    renderSearch(query.split(/\s+/), 1);
  }

  input.addEventListener("input", update);
  field.addEventListener("change", update);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    update();
  });
  clear.addEventListener("click", () => {
    input.value = "";
    update();
    input.focus();
  });
  update();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializePublicationsPagination, { once: true });
} else {
  initializePublicationsPagination();
}
