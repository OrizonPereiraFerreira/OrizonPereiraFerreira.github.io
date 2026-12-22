// Renders the page from js/data.js. To add a paper, a repository or a student, edit data.js only.
(function () {
  "use strict";
  const ME = /O\.\s*P\.\s*Ferreira/;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const el = (id) => document.getElementById(id);

  function authors(list) {
    const P = DATA.people || {};
    return list
      .map((a) => {
        if (ME.test(a)) return "<b>" + esc(a) + "</b>";
        return P[a] ? "<a class='coauthor' href='" + esc(P[a]) + "'>" + esc(a) + "</a>" : esc(a);
      })
      .join(", ");
  }

  const ICON = {
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
    github: '<svg viewBox="0 0 16 16" aria-hidden="true" class="fill"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
    code: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/></svg>'
  };

  function badges(p) {
    const b = [];
    if (p.url) b.push('<a class="badge" href="' + esc(p.url) + '">' + ICON.link + (p.url.includes("doi.org") ? "DOI" : p.url.includes("arxiv.org") ? "arXiv" : "Link") + "</a>");
    if (p.pdf) b.push('<a class="badge" href="' + esc(p.pdf) + '">' + ICON.pdf + "PDF</a>");
    if (p.code) b.push('<a class="badge code" href="' + esc(p.code) + '">' + ICON.code + "Code</a>");
    return b.length ? '<span class="badges">' + b.join("") + "</span>" : "";
  }

  function pubItem(p) {
    const title = p.url ? '<a href="' + esc(p.url) + '">' + p.title + "</a>" : p.title;
    const venue = p.venueUrl ? "<a class='journal' href='" + esc(p.venueUrl) + "'>" + esc(p.venue) + "</a>" : esc(p.venue || "");
    const ref = [p.ref, p.year].filter(Boolean).join(", ");
    return (
      "<li class='pub" + (p.n ? "" : " nonum") + "'>" +
      "<span class='num'>" + (p.n ? p.n : "") + "</span>" +
      "<div class='body'>" +
      "<div class='ptitle'>" + title + (p.status ? " <span class='status'>" + esc(p.status) + "</span>" : "") + "</div>" +
      "<div class='authors'>" + authors(p.authors) + "</div>" +
      "<div class='venue'><i>" + venue + "</i>" + (ref ? ", " + esc(ref) : "") + badges(p) + "</div>" +
      "</div></li>"
    );
  }

  // Publications
  // Sort before filtering so searches retain the same visible numbers.
  // Work on copies to keep the original CV numbers in DATA.
  const pending = (p) => p.status === "To appear" || !p.ref;
  const dateKey = (p) => p.publicationDate || String(p.year || "");
  const groups = DATA.publications.map((g) => {
    if (g.name !== "Articles in journals") return g;
    const items = g.items.slice().sort((a, b) =>
      Number(pending(b)) - Number(pending(a)) || dateKey(b).localeCompare(dateKey(a))
    );
    return { ...g, items: items.map((p, i) => ({ ...p, n: items.length - i })) };
  });
  const total = groups.reduce((s, g) => s + g.items.length, 0);
  el("pub-count").textContent = total + " items";
  // Preprints have no stored number: count them down like the other lists.
  groups.filter((g) => /preprint/i.test(g.name)).forEach((g) => g.items.forEach((p, i) => { if (!p.n) p.n = g.items.length - i; }));

  function renderPubs() {
    const q = el("pub-search").value.trim().toLowerCase();
    const onlyCode = el("pub-code").checked;
    let shown = 0;
    const html = groups
      .map((g) => {
        const items = g.items.filter((p) => {
          if (onlyCode && !p.code) return false;
          if (!q) return true;
          const hay = (p.authors.join(" ") + " " + p.title.replace(/<[^>]+>/g, "") + " " + (p.venue || "") + " " + (p.year || "")).toLowerCase();
          return q.split(/\s+/).every((w) => hay.includes(w));
        });
        if (!items.length) return "";
        shown += items.length;
        let out = "<div class='pubgroup'><h3>" + esc(g.name) + " <span class='gcount'>" + items.length + "</span></h3>";
        out += "<ol class='pubs'>" + items.map(pubItem).join("") + "</ol>";
        return out + "</div>";
      })
      .join("");
    el("pub-list").innerHTML = html || "<p class='empty'>No publication matches the search.</p>";
    el("pub-shown").textContent = shown === total ? "" : shown + " of " + total + " shown";
    el("pub-list").querySelectorAll('a[href^="http"]').forEach((a) => { a.target = "_blank"; a.rel = "noopener noreferrer"; });
  }
  el("pub-search").addEventListener("input", renderPubs);
  el("pub-code").addEventListener("change", renderPubs);
  renderPubs();

  // Software
  el("software-list").innerHTML =
    "<div class='cards software'>" +
    (DATA.software || [])
      .map(
        (w) =>
          "<div class='card'><div class='ptitle'><a href='" + esc(w.url) + "'>" + esc(w.name) + "</a></div>" +
          "<div class='meta'>" + w.authors.map((a) => (a.github ? "<a class='author' href='" + esc(a.github) + "' title='GitHub: " + esc(a.github.replace("https://github.com/", "")) + "'>" + ICON.github + esc(a.name) + "</a>" : esc(a.name))).join(", ") + "</div>" +
          "<p class='desc'>" + esc(w.description) + "</p>" +
          "<div class='row'><span class='tags'>" + (w.tags || []).map((t) => "<span class='chip'>" + esc(t) + "</span>").join(" ") + "</span>" +
          "<span class='links'><a class='badge' href='" + esc(w.url) + "'>" + ICON.link + "Open app</a>" +
          (w.code ? " <a class='badge code' href='" + esc(w.code) + "'>" + ICON.code + "Code</a>" : "") + "</span></div></div>"
      )
      .join("") +
    "</div>";

  // Supervision
  function people(list) {
    return (
      "<ol class='people'>" +
      list
        .map(
          (s) =>
            "<li><span class='y'>" + esc(s.year) + "</span><div><div class='who'>" +
            (s.lattes ? "<a href='" + esc(s.lattes) + "'>" + esc(s.name) + "</a>" : esc(s.name)) + "</div>" +
            "<div class='what'>" + (s.doc ? "<a href='" + esc(s.doc) + "'>" + esc(s.title) + "</a>" : esc(s.title)) + "</div>" +
            "<div class='inst'>" + esc(s.info) + "</div></div></li>"
        )
        .join("") +
      "</ol>"
    );
  }
  el("students").innerHTML =
    "<h3>Current students</h3>" + people(DATA.students.current) +
    "<h3>Ph.D. theses (" + DATA.students.phd.length + ")</h3>" + people(DATA.students.phd) +
    "<h3>Master's dissertations (" + DATA.students.msc.length + ")</h3>" + people(DATA.students.msc);

  // Events
  const ev = (e) =>
    "<li><a href='" + esc(e.url) + "'>" + esc(e.name) + "</a><span class='detail'>" + esc(e.detail) + "</span></li>";
  const E = DATA.events;
  const nPrev = E.previous.reduce((s, y) => s + y.items.length, 0);
  el("events-list").innerHTML =
    "<h3>Forthcoming</h3><ul class='events'>" + E.forthcoming.map(ev).join("") + "</ul>" +
    "<details class='past'><summary>Previous events (" + nPrev + ")</summary>" +
    E.previous.map((y) => "<div class='year'>" + y.year + "</div><ul class='events'>" + y.items.map(ev).join("") + "</ul>").join("") +
    "<div class='year'>Seminar series</div><ul class='events'>" + E.series.map(ev).join("") + "</ul>" +
    "</details>";

  el("updated").textContent = DATA.updated;

  // Links to other sites open in a new tab; links to sections of this page do not.
  document.querySelectorAll('a[href^="http"], a[href^="//"]').forEach((a) => {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  });

  // The header is fixed; the page starts below it, whatever its height on this screen.
  const head = document.querySelector(".masthead");
  const side = document.querySelector(".aside-inner");
  const layout = document.querySelector(".layout");
  const setHead = () => {
    document.documentElement.style.setProperty("--head", head.offsetHeight + "px");
    // the pinned side column takes no room in the page, so keep the page at least as tall as it
    layout.style.minHeight = getComputedStyle(side).position === "fixed" ? side.scrollHeight + 72 + "px" : "";
  };
  setHead();
  window.addEventListener("resize", setHead);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setHead);

  // The menu works as tabs: only the selected section is shown, and the bar stays on screen.
  const sections = Array.from(document.querySelectorAll("main > section"));
  const navLinks = Array.from(document.querySelectorAll(".masthead nav a"));
  function show(id) {
    if (!sections.some((s) => s.id === id)) id = sections[0].id;
    sections.forEach((s) => { s.hidden = s.id !== id; });
    navLinks.forEach((a) => {
      const on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));
  show(location.hash.slice(1));
})();
