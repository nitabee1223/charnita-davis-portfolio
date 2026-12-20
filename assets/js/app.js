/* ==========================================================================
   Charnita Davis — Portfolio scripts
   Plain JavaScript, no build step. Each page sets <body data-page="...">
   and this file runs the matching renderer.

   Content lives in /data/*.json. Any text written in [square brackets] is
   treated as a placeholder and highlighted on the page until you replace it.
   ========================================================================== */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  /* ---------- Helpers ------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const cache = {};

  function getJSON(path) {
    if (!cache[path]) {
      cache[path] = fetch(path, { cache: "no-cache" }).then((r) => {
        if (!r.ok) throw new Error(`Could not load ${path} (${r.status})`);
        return r.json();
      });
    }
    return cache[path];
  }

  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  const isPlaceholder = (s) => typeof s === "string" && /^\s*\[[\s\S]*\]\s*$/.test(s);

  /** Escape text; wrap [placeholder] strings so they are visibly marked. */
  function txt(s) {
    if (isPlaceholder(s)) return `<span class="ph" title="Placeholder — replace with real content">${esc(s)}</span>`;
    return esc(s);
  }

  /** Render a string or array of strings as paragraphs. */
  function paras(value) {
    const list = Array.isArray(value) ? value : value ? [value] : [];
    return list.map((p) => `<p>${txt(p)}</p>`).join("");
  }

  /** Only allow relative paths or http(s) URLs as media / link sources. */
  function safeUrl(u) {
    if (!u || isPlaceholder(u)) return "";
    const s = String(u).trim();
    if (/^(https?:)?\/\//i.test(s) || /^[\w./-][^:]*$/.test(s) || /^mailto:/i.test(s)) return s;
    return "";
  }

  function param(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function showError(el, err) {
    console.error(err);
    const local = location.protocol === "file:";
    el.innerHTML = `<div class="error-box" role="alert"><p><strong>Content could not be loaded.</strong></p>
      <p>${local
        ? "This page loads its content from the <code>data</code> folder, which browsers block when a file is opened directly. Preview the site through a local web server instead — see README.md."
        : esc(err.message)}</p></div>`;
  }

  const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999);
  const pad = (n) => String(n).padStart(2, "0");

  /* ---------- Global: header, nav, footer, contact ------------------------- */
  function initNav() {
    const header = $(".site-header");
    const toggle = $(".nav-toggle");
    const nav = $("#site-nav");
    if (!toggle || !nav) return;

    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener("click", (e) => {
      if (!header.contains(e.target)) setOpen(false);
    });
    window.matchMedia("(min-width: 52.0625rem)").addEventListener("change", () => setOpen(false));

    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initFooter() {
    document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  }

  async function initContact() {
    const targets = document.querySelectorAll("[data-contact]");
    const resumeLinks = document.querySelectorAll("[data-resume-link]");
    if (!targets.length && !resumeLinks.length) return;
    try {
      const site = await getJSON("data/site.json");
      const c = site.contact || {};
      targets.forEach((el) => {
        const key = el.dataset.contact;
        const val = c[key];
        if (!val) { el.closest("li")?.remove(); return; }
        if (isPlaceholder(val)) { el.innerHTML = txt(val); return; }
        if (key === "email") el.innerHTML = `<a href="mailto:${esc(val)}">${esc(val)}</a>`;
        else if (key === "linkedin") el.innerHTML = `<a href="${esc(safeUrl(val))}" rel="noopener">${esc(val.replace(/^https?:\/\/(www\.)?/, ""))}</a>`;
        else el.textContent = val;
      });
      document.querySelectorAll("[data-contact-email-btn]").forEach((btn) => {
        if (c.email && !isPlaceholder(c.email)) btn.href = `mailto:${c.email}`;
      });
      if (resumeLinks.length) {
        // If the résumé PDF hasn't been added yet, mark the buttons as placeholders.
        const pdf = safeUrl(site.resumePdf);
        const exists = pdf && location.protocol !== "file:"
          ? await fetch(pdf, { method: "HEAD" }).then((r) => r.ok).catch(() => false)
          : false;
        resumeLinks.forEach((a) => {
          if (exists) { a.href = pdf; a.setAttribute("download", ""); return; }
          a.removeAttribute("href");
          a.setAttribute("role", "link");
          a.setAttribute("aria-disabled", "true");
          a.title = `Placeholder — add your résumé PDF at ${site.resumePdf}`;
          const note = a.parentElement.querySelector("[data-resume-note]");
          if (note) note.hidden = false;
        });
      }
    } catch (err) {
      console.error(err);
    }
  }

  /* ---------- Shared renderers --------------------------------------------- */
  function projectCard(p, i) {
    const href = `project.html?id=${encodeURIComponent(p.id)}`;
    const img = p.thumbnail?.src ? `<div class="card-media"><img src="${esc(safeUrl(p.thumbnail.src))}" alt="" loading="lazy" decoding="async"></div>` : "";
    return `<article class="card">
      ${img}
      <div class="card-body">
        <p class="meta"><span>Case study ${pad(i + 1)}</span><span class="dot" aria-hidden="true">·</span><span>${esc(p.category || "")}</span></p>
        <h3><a href="${href}">${esc(p.title)}</a></h3>
        <p>${txt(p.summary)}</p>
        <span class="card-cta" aria-hidden="true">Read case study</span>
      </div>
    </article>`;
  }

  function sampleCard(s, categories) {
    const cat = categories.find((c) => c.id === s.category);
    const href = `sample.html?id=${encodeURIComponent(s.id)}`;
    const typeLabel = cat ? cat.label.replace(/s$/, "") : s.category;
    const fmt = formatLabel(s.media);
    const img = s.thumbnail?.src ? `<div class="card-media"><img src="${esc(safeUrl(s.thumbnail.src))}" alt="" loading="lazy" decoding="async"></div>` : "";
    return `<article class="card" data-category="${esc(s.category)}">
      ${img}
      <p class="meta"><span>${esc(typeLabel)}</span>${fmt.toLowerCase() !== typeLabel.toLowerCase() ? `<span class="dot" aria-hidden="true">·</span><span>${esc(fmt)}</span>` : ""}</p>
      <h3><a href="${href}">${txt(s.title)}</a></h3>
      <p>${txt(s.summary)}</p>
      <span class="card-cta" aria-hidden="true">View sample</span>
    </article>`;
  }

  function formatLabel(media) {
    const map = { html5: "Interactive", pdf: "PDF", video: "Video", embed: "Video", image: "Images" };
    return media ? map[media.type] || media.type : "Document";
  }

  /**
   * Media renderer — used by case studies and work samples.
   * Supported types: html5 | pdf | video | embed | image
   */
  function renderMedia(m) {
    if (!m) return "";
    const caption = m.caption ? `<figcaption>${txt(m.caption)}</figcaption>` : "";
    const title = esc(m.title || "Embedded content");

    if (m.type === "image") {
      const images = (m.images || []).filter(Boolean);
      const ready = images.filter((im) => safeUrl(im.src));
      if (!ready.length) return placeholderMedia("Images", "assets/images/…", "media.images[].src");
      return `<figure class="media"><ul class="gallery">${ready.map((im, i) => `
        <li><figure>
          <button type="button" data-lightbox="${esc(safeUrl(im.src))}" data-caption="${esc(im.caption || "")}" aria-label="Enlarge image ${i + 1}: ${esc(im.alt || "")}">
            <img src="${esc(safeUrl(im.src))}" alt="${esc(im.alt || "")}" loading="lazy">
          </button>
          ${im.caption ? `<figcaption>${txt(im.caption)}</figcaption>` : ""}
        </figure></li>`).join("")}</ul>${caption}</figure>`;
    }

    const src = safeUrl(m.src);
    if (!src) {
      const where = { html5: "assets/elearning/your-module/index.html", pdf: "assets/docs/your-file.pdf", video: "assets/video/your-video.mp4", embed: "https://www.youtube-nocookie.com/embed/VIDEO_ID" }[m.type] || "assets/…";
      return placeholderMedia(formatLabel(m), where, "media.src");
    }

    if (m.type === "html5") {
      return `<figure class="media">
        <div class="media-toolbar"><span>Interactive module — works best on a larger screen.</span>
          <a href="${esc(src)}" target="_blank" rel="noopener">Launch full screen<span class="visually-hidden"> (opens in a new tab)</span> ↗</a></div>
        <div class="media-frame media-frame--html5"><iframe src="${esc(src)}" title="${title}" loading="lazy" allow="fullscreen; autoplay"></iframe></div>
        ${caption}</figure>`;
    }
    if (m.type === "pdf") {
      return `<figure class="media">
        <div class="media-toolbar"><span>PDF preview</span>
          <a href="${esc(src)}" target="_blank" rel="noopener">Open PDF<span class="visually-hidden"> (opens in a new tab)</span> ↗</a></div>
        <div class="media-frame media-frame--pdf"><iframe src="${esc(src)}#view=FitH" title="${title}" loading="lazy"></iframe></div>
        ${caption}</figure>`;
    }
    if (m.type === "video") {
      const poster = safeUrl(m.poster);
      const track = safeUrl(m.captions) ? `<track kind="captions" src="${esc(safeUrl(m.captions))}" srclang="${esc(m.captionsLang || "en")}" label="English" default>` : "";
      return `<figure class="media"><div class="media-frame media-frame--video">
        <video controls preload="metadata" ${poster ? `poster="${esc(poster)}"` : ""} aria-label="${title}">
          <source src="${esc(src)}">${track}
          Your browser does not support embedded video. <a href="${esc(src)}">Download the video</a>.
        </video></div>${caption}</figure>`;
    }
    if (m.type === "embed") {
      return `<figure class="media"><div class="media-frame media-frame--video">
        <iframe src="${esc(src)}" title="${title}" loading="lazy" allow="accelerometer; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>
        </div>${caption}</figure>`;
    }
    return "";
  }

  function placeholderMedia(kind, where, field) {
    return `<div class="media media-placeholder" role="note">
      <div><strong>Placeholder · ${esc(kind)}</strong>
      <p>Asset not added yet. Add the file at <code>${esc(where)}</code> and set <code>${esc(field)}</code> in the data file.</p></div>
    </div>`;
  }

  function initLightbox(root) {
    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lightbox]");
      if (!btn) return;
      let dlg = $("#lightbox");
      if (!dlg) {
        dlg = document.createElement("dialog");
        dlg.id = "lightbox";
        dlg.className = "lightbox";
        dlg.setAttribute("aria-label", "Enlarged image");
        dlg.innerHTML = `<button type="button" class="btn btn--light lightbox-close">Close</button><img alt=""><p></p>`;
        document.body.appendChild(dlg);
        dlg.querySelector(".lightbox-close").addEventListener("click", () => dlg.close());
        dlg.addEventListener("click", (ev) => { if (ev.target === dlg) dlg.close(); });
      }
      const img = btn.querySelector("img");
      dlg.querySelector("img").src = btn.dataset.lightbox;
      dlg.querySelector("img").alt = img ? img.alt : "";
      dlg.querySelector("p").textContent = btn.dataset.caption || "";
      dlg.showModal();
    });
  }

  function downloadsList(list) {
    if (!list || !list.length) return "";
    return `<ul class="downloads">${list.map((d) => {
      const href = safeUrl(d.src);
      const meta = [d.format, d.size].filter(Boolean).map(txt).join(" · ");
      if (!href) return `<li><span class="downloads-ph" style="display:flex;justify-content:space-between;gap:1rem;padding:.9rem 1rem;border:1px dashed var(--accent)">${txt(d.label)} <span class="file-meta">Placeholder — file not added</span></span></li>`;
      return `<li><a href="${esc(href)}" download>${txt(d.label)} <span class="file-meta">${meta}<span aria-hidden="true"> ↓</span></span></a></li>`;
    }).join("")}</ul>`;
  }

  /* ---------- Page: Home --------------------------------------------------- */
  async function pageHome() {
    const el = $("#featured-projects");
    if (!el) return;
    try {
      const { projects } = await getJSON("data/projects.json");
      const sorted = [...projects].sort(byOrder);
      const featured = sorted.filter((p) => p.featured).slice(0, 3);
      el.innerHTML = featured.map((p) => projectCard(p, sorted.indexOf(p))).join("");
    } catch (err) { showError(el, err); }
  }

  /* ---------- Page: Projects ----------------------------------------------- */
  async function pageProjects() {
    const el = $("#project-grid");
    try {
      const { projects } = await getJSON("data/projects.json");
      const sorted = [...projects].sort(byOrder);
      el.innerHTML = sorted.map(projectCard).join("");
    } catch (err) { showError(el, err); }
  }

  /* ---------- Page: Case study template ------------------------------------ */
  async function pageProject() {
    const el = $("#case-study");
    try {
      const { projects } = await getJSON("data/projects.json");
      const sorted = [...projects].sort(byOrder);
      const id = param("id");
      const idx = sorted.findIndex((p) => p.id === id);
      const p = sorted[idx];
      if (!p) {
        el.innerHTML = `<div class="container section"><h1>Project not found</h1><p>This case study may have moved. <a href="projects.html">Browse all projects</a>.</p></div>`;
        document.title = "Project not found — Charnita Davis";
        return;
      }
      document.title = `${p.title} — Case Study — Charnita Davis`;
      const g = p.atAGlance || {};
      const { samples = [] } = await getJSON("data/samples.json").catch(() => ({}));

      // Sections are built from data; any section with no data is skipped.
      const sections = [];
      const add = (id, title, html) => { if (html) sections.push({ id, title, html }); };

      add("overview", "Project overview", paras(p.overview));
      add("challenge", "Business challenge", paras(p.challenge));
      add("audience", "Audience", paras(p.audience));
      add("role", "My role", paras(p.role));
      add("tools", "Tools", p.tools?.length ? `<ul class="tag-list">${p.tools.map((t) => `<li>${txt(t)}</li>`).join("")}</ul>` : "");
      add("process", "Design process", p.process?.length ? `<ol class="process">${p.process.map((s) => `
          <li><h3>${txt(s.phase)}</h3><p>${txt(s.description)}</p></li>`).join("")}</ol>` : "");
      const mediaHtml = (p.media || []).map(renderMedia).join("");
      const delivHtml = p.deliverables?.length ? `<ul class="deliverables">${p.deliverables.map((d) => {
          const s = d.sampleId && samples.find((x) => x.id === d.sampleId);
          return `<li><h3>${txt(d.title)}</h3><p>${txt(d.description)}</p>${s ? `<a href="sample.html?id=${encodeURIComponent(s.id)}">View sample →</a>` : ""}</li>`;
        }).join("")}</ul>` : "";
      add("deliverables", "Deliverables", (mediaHtml ? `<div class="mt-l">${mediaHtml}</div>` : "") + delivHtml);
      const r = p.results || {};
      add("results", "Results", (r.metrics?.length ? `<ul class="results">${r.metrics.map((m) => `
          <li><span class="metric">${txt(m.value)}</span><span class="label">${txt(m.label)}</span></li>`).join("")}</ul>` : "") + paras(r.summary));

      const glanceRow = (label, val) => {
        if (!val || (Array.isArray(val) && !val.length)) return "";
        const v = Array.isArray(val) ? `<ul>${val.map((x) => `<li>${txt(x)}</li>`).join("")}</ul>` : txt(val);
        return `<div><dt>${label}</dt><dd>${v}</dd></div>`;
      };
      const next = sorted[(idx + 1) % sorted.length];
      const hero = p.heroImage?.src ? `<figure class="cs-hero container"><img src="${esc(safeUrl(p.heroImage.src))}" alt="${esc(p.heroImage.alt || "")}"></figure>` : "";

      el.innerHTML = `
        <nav class="breadcrumb container" aria-label="Breadcrumb"><ol>
          <li><a href="projects.html">Projects</a></li><li><span aria-current="page">${esc(p.title)}</span></li></ol></nav>
        <header class="cs-header container">
          <p class="kicker"><span class="num">${pad(idx + 1)}</span> ${esc(p.category || "Case study")}</p>
          <h1>${esc(p.title)}</h1>
          <p class="lede">${txt(p.summary)}</p>
        </header>
        ${hero}
        <div class="container cs-layout">
          <aside class="glance" aria-labelledby="glance-title">
            <h2 id="glance-title">At a glance</h2>
            <dl>
              ${glanceRow("Role", g.role)}${glanceRow("Audience", g.audience)}${glanceRow("Timeline", g.timeline)}
              ${glanceRow("Tools", g.tools)}${glanceRow("Deliverables", g.deliverables)}
            </dl>
            <nav class="toc" aria-label="On this page">${sections.map((s) => `<a href="#${s.id}">${s.title}</a>`).join("")}</nav>
          </aside>
          <div class="cs-body">
            ${sections.map((s, i) => `<section class="cs-section" id="${s.id}" aria-labelledby="${s.id}-h">
              <h2 id="${s.id}-h"><span class="num" aria-hidden="true">${pad(i + 1)}</span>${s.title}</h2>${s.html}</section>`).join("")}
          </div>
        </div>
        ${next && next !== p ? `<div class="container next-project"><a href="project.html?id=${encodeURIComponent(next.id)}">
          <span class="meta">Next case study</span><span class="title">${esc(next.title)}</span></a></div>` : ""}`;
      initLightbox(el);
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    } catch (err) { showError(el, err); }
  }

  /* ---------- Page: Work samples (filterable) ------------------------------ */
  async function pageSamples() {
    const grid = $("#sample-grid");
    const filterList = $("#sample-filters");
    const status = $("#filter-status");
    try {
      const { categories, samples } = await getJSON("data/samples.json");
      const count = (id) => samples.filter((s) => id === "all" || s.category === id).length;
      const cats = [{ id: "all", label: "All" }, ...categories.filter((c) => count(c.id) > 0)];

      filterList.innerHTML = cats.map((c) => `<li><button type="button" class="filter-btn" data-filter="${esc(c.id)}" aria-pressed="false">
          ${esc(c.label)}<span class="count">(${count(c.id)})</span></button></li>`).join("");

      const apply = (id, push) => {
        if (!cats.some((c) => c.id === id)) id = "all";
        filterList.querySelectorAll(".filter-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === id)));
        const list = samples.filter((s) => id === "all" || s.category === id);
        grid.innerHTML = list.length ? list.map((s) => sampleCard(s, categories)).join("")
          : `<p class="empty-state">No samples in this category yet.</p>`;
        const label = cats.find((c) => c.id === id).label;
        status.textContent = id === "all" ? `Showing all ${list.length} samples` : `Showing ${list.length} ${list.length === 1 ? "sample" : "samples"} in ${label}`;
        if (push) {
          const url = new URL(location.href);
          id === "all" ? url.searchParams.delete("type") : url.searchParams.set("type", id);
          history.replaceState(null, "", url);
        }
      };
      filterList.addEventListener("click", (e) => {
        const b = e.target.closest(".filter-btn");
        if (b) apply(b.dataset.filter, true);
      });
      apply(param("type") || "all", false);
    } catch (err) { showError(grid, err); }
  }

  /* ---------- Page: Single work sample ------------------------------------- */
  async function pageSample() {
    const el = $("#sample");
    try {
      const { categories, samples } = await getJSON("data/samples.json");
      const s = samples.find((x) => x.id === param("id"));
      if (!s) {
        el.innerHTML = `<div class="container section"><h1>Sample not found</h1><p><a href="samples.html">Browse all work samples</a>.</p></div>`;
        return;
      }
      const cat = categories.find((c) => c.id === s.category);
      document.title = `${isPlaceholder(s.title) ? "Work sample" : s.title} — Charnita Davis`;
      let related = "";
      if (s.relatedProject) {
        const { projects } = await getJSON("data/projects.json").catch(() => ({ projects: [] }));
        const p = projects.find((x) => x.id === s.relatedProject);
        if (p) related = `<div><dt>Related case study</dt><dd><a href="project.html?id=${encodeURIComponent(p.id)}">${esc(p.title)}</a></dd></div>`;
      }
      el.innerHTML = `
        <nav class="breadcrumb container" aria-label="Breadcrumb"><ol>
          <li><a href="samples.html">Work samples</a></li>
          ${cat ? `<li><a href="samples.html?type=${encodeURIComponent(cat.id)}">${esc(cat.label)}</a></li>` : ""}
          <li><span aria-current="page">${txt(s.title)}</span></li></ol></nav>
        <header class="cs-header container">
          <p class="kicker">${esc(cat ? cat.label : "Work sample")}</p>
          <h1>${txt(s.title)}</h1>
          <p class="lede">${txt(s.summary)}</p>
        </header>
        <div class="container sample-layout section--tight">
          <div>
            ${renderMedia(s.media)}
            ${s.notes?.length ? `<h2 class="visually-hidden">About this sample</h2>${paras(s.notes)}` : ""}
          </div>
          <aside class="glance" aria-labelledby="glance-title">
            <h2 id="glance-title">Details</h2>
            <dl>
              <div><dt>Type</dt><dd>${esc(cat ? cat.label.replace(/s$/, "") : s.category)}</dd></div>
              <div><dt>Format</dt><dd>${esc(formatLabel(s.media))}</dd></div>
              ${s.tools?.length ? `<div><dt>Tools</dt><dd><ul>${s.tools.map((t) => `<li>${txt(t)}</li>`).join("")}</ul></dd></div>` : ""}
              ${related}
            </dl>
            ${s.downloads?.length ? `<h2 class="mt-l" id="dl-title">Downloads</h2>${downloadsList(s.downloads)}` : ""}
          </aside>
        </div>`;
      initLightbox(el);
    } catch (err) { showError(el, err); }
  }

  /* ---------- Page: Résumé ------------------------------------------------- */
  async function pageResume() {
    const el = $("#resume");
    try {
      const r = await getJSON("data/resume.json");
      const entry = (e) => `<li>
          <p class="dates">${txt(e.dates)}</p>
          <div><h3>${txt(e.title || e.credential)}</h3>
            <p class="org">${txt(e.organization || e.institution)}${e.location ? ` <span class="muted">· ${txt(e.location)}</span>` : ""}</p>
            ${e.highlights?.length ? `<ul>${e.highlights.map((h) => `<li>${txt(h)}</li>`).join("")}</ul>` : ""}
            ${e.details ? `<p class="muted">${txt(e.details)}</p>` : ""}
          </div></li>`;
      const block = (title, items) => items?.length ? `<section class="section--tight two-col" aria-labelledby="r-${title.replace(/\W/g, "")}">
          <h2 id="r-${title.replace(/\W/g, "")}">${title}</h2><ol class="timeline">${items.map(entry).join("")}</ol></section>` : "";
      el.innerHTML = `
        ${r.summary ? `<section class="section--tight two-col" aria-labelledby="r-summary"><h2 id="r-summary">Summary</h2><div>${paras(r.summary)}</div></section>` : ""}
        ${block("Experience", r.experience)}
        ${block("Education", r.education)}
        ${block("Certifications", r.certifications)}
        ${r.skills?.length ? `<section class="section--tight two-col" aria-labelledby="r-skills"><h2 id="r-skills">Skills</h2>
          <div class="skills">${r.skills.map((g) => `<div><h3>${esc(g.group)}</h3><ul>${g.items.map((i) => `<li>${txt(i)}</li>`).join("")}</ul></div>`).join("")}</div></section>` : ""}`;
    } catch (err) { showError(el, err); }
  }

  /* ---------- Boot --------------------------------------------------------- */
  initNav();
  initFooter();
  initContact();
  const pages = { home: pageHome, projects: pageProjects, project: pageProject, samples: pageSamples, sample: pageSample, resume: pageResume };
  const run = pages[document.body.dataset.page];
  if (run) run();
})();
