import { childSide, kidColumns } from "./kids.js";
import { schoolPages } from "./school-render.js";

const PROBLEMS = {
  uzavreno: "Tahle objednávka už není otevřená. Stránka ukazuje aktuální stav.",
  jidelna: "Jídelna objednávku odmítla. Zkuste to znovu.",
  spojeni: "Spojení s jídelnou vypadlo. Zkuste to znovu.",
  ":ORDERS_NOT_ALLOWED": "Objednávky na tento měsíc ještě nejsou povolené.",
  ":ORDERS_BLOCKED": "Objednávky na tento den jsou blokované.",
  ":ORDERS_NOT_COOKING_DAY": "Tento den se nevaří.",
  ":ORDERS_TOO_LATE": "Na tento den už objednat nejde.",
  ":ORDERS_MAX_MENU": "Tohle menu pro dítě objednat nejde.",
  ":ORDERS_CANNOT_ORDER": "Objednat už nejde, termín vypršel.",
  ":ORDERS_CANNOT_CHANGE": "Objednávku už nejde změnit.",
  ":ORDERS_CANNOT_CANCEL": "Objednávku už nejde zrušit.",
  ":ORDERS_FORBIDDEN_FOR_CANTEEN": "Jídelna teď objednávání pozastavila. Zkuste to za chvíli.",
  ":ORDERS_NO_MONEY": "Na účtě není dost kreditu.",
};

export function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function page(title, body, head = "") {
  return `<!DOCTYPE html>
<html lang="cs">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${esc(title)}</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,560;9..144,650&family=Outfit:wght@420;560;640&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/style.css">
  ${head}
</head>
<body>
${body}
</body>
</html>`;
}

export const BUILD = "uloziste-1";

export function messagePage(title, text) {
  return page(title, `<header class="mast"><div class="wrap mast-inner"><p class="eyebrow">Školní jídelna</p><h1>${esc(title)}</h1></div></header>
<main class="wrap"><section class="panel"><p>${esc(text)}</p><p class="school-meta">Nasazení ${BUILD}</p></section></main>`);
}

export function loginPage({ csrf, error = "" }) {
  return page("Vstup k obědům", `<header class="mast"><div class="wrap mast-inner"><p class="eyebrow">Školní jídelna</p><h1>Vstup k obědům</h1></div></header>
<main class="wrap"><section class="panel">
${error ? `<p class="flash flash-bad">${esc(error)}</p>` : ""}
<form method="post" action="/vstup">
  <input type="hidden" name="csrf" value="${esc(csrf)}">
  <label for="kod">Přístupový kód</label>
  <input id="kod" name="kod" type="password" autocomplete="current-password" required>
  <button type="submit" class="btn btn-primary">Vstoupit</button>
</form>
</section></main>`);
}

function buttonForm(button, cell, row, csrf) {
  const menu = button.menu_type_id == null
    ? ""
    : `<input type="hidden" name="menu_type_id" value="${esc(button.menu_type_id)}">`;
  return `<form method="post" action="/objednat" data-confirm="${esc(button.confirm)}">
    <input type="hidden" name="csrf" value="${esc(csrf)}">
    <input type="hidden" name="visitor_id" value="${esc(cell.visitor_id)}">
    <input type="hidden" name="day" value="${esc(row.iso)}">
    <input type="hidden" name="action" value="${esc(button.action)}">
    ${menu}
    <button type="submit" class="btn btn-${esc(button.kind)}">${esc(button.label)}</button>
  </form>`;
}

const PAGES = [
  ["zpravy", "Zprávy"],
  ["rozvrhy", "Rozvrhy"],
  ["hodnoceni", "Hodnocení"],
  ["obedy", "Obědy"],
  ["platby", "Platby"],
  ["debug", "Debug info"],
];

const PAGE_BOOT = `<script>
  (function () {
    var pages = ["zpravy", "rozvrhy", "hodnoceni", "obedy", "platby", "debug"];
    var hash = (location.hash || "").replace(/^#/, "");
    var page = pages.indexOf(hash) >= 0 ? hash : (location.search.indexOf("zprava=") >= 0 ? "obedy" : "zpravy");
    document.documentElement.dataset.page = page;
  })();
</script>`;

function dayCard(row, cell, csrf) {
  return `<article class="day-card${row.is_today ? " is-today" : ""}" id="den-${esc(row.iso)}-${esc(cell.visitor_id)}">
    <h3><span class="weekday">${esc(row.weekday)}</span> <span class="daynum">${esc(row.day_label)}</span>${row.is_today ? ' <span class="today-mark">dnes</span>' : ""}</h3>
    <p class="status status-${esc(cell.tone)}">${esc(cell.status)}</p>
    ${cell.mains.map((dish) => `<p class="dish${dish.selected ? " is-selected" : ""}">${esc(dish.name)}</p>`).join("")}
    ${cell.extras.length ? `<ul class="extras">${cell.extras.map((extra) => `<li><span>${esc(extra.type_name)}</span> ${esc(extra.name)}</li>`).join("")}</ul>` : ""}
    ${cell.note ? `<p class="note">${esc(cell.note)}</p>` : ""}
    ${cell.buttons.map((button) => buttonForm(button, cell, row, csrf)).join("")}
  </article>`;
}

function lunchChild(child, board, csrf) {
  const openItems = board.still_open.filter((item) => item.visitor_id === child.visitor_id);
  const open = openItems.length
    ? `<section class="open-list"><h3>Ještě k objednání</h3><ul>${openItems.map((item) => `<li>
        <a href="#den-${esc(item.iso)}-${esc(item.visitor_id)}"><span>${esc(item.when)}</span><em>${esc(item.dish)}</em></a>
        <form method="post" action="/objednat" data-confirm="${esc(item.confirm)}">
          <input type="hidden" name="csrf" value="${esc(csrf)}">
          <input type="hidden" name="visitor_id" value="${esc(item.visitor_id)}">
          <input type="hidden" name="day" value="${esc(item.iso)}">
          <input type="hidden" name="action" value="order">
          <input type="hidden" name="menu_type_id" value="${esc(item.menu_type_id)}">
          <button type="submit" class="btn btn-primary">Objednat</button>
        </form>
      </li>`).join("")}</ul></section>`
    : "";
  const weeks = board.weeks.map((week) => {
    const days = week.rows.map((row) => {
      const cell = row.cells.find((item) => item.visitor_id === child.visitor_id);
      return cell ? dayCard(row, cell, csrf) : "";
    }).join("");
    return `<section class="kid-week"><h3>${esc(week.title)}</h3><p class="range">${esc(week.range_label)}</p>${days}</section>`;
  }).join("");
  return `<article class="credit${child.low_credit ? " is-low" : ""}">
      <p class="credit-meta">${esc(child.full_name)}${child.class_label ? ` · ${esc(child.class_label)}` : ""}</p>
      <p class="credit-amount">${esc(child.credit_label)}</p>
      <p class="credit-label">${child.low_credit ? "Kredit je nižší než cena oběda" : "Kredit na účtě"}</p>
    </article>
    ${open}
    ${weeks}`;
}

function lunchPage(board, csrf) {
  if (board.empty) {
    return `<section class="panel"><h2>U účtu nejsou žádné děti</h2><p>V e-Jídelníčku k tomuto e-mailu není přidaný strávník.</p></section>`;
  }
  const buckets = { nika: "", lily: "", other: "" };
  for (const child of board.children) {
    const side = childSide(child.given_name, child.full_name);
    const html = lunchChild(child, board, csrf);
    if (side === "nika" || side === "lily") buckets[side] += html;
    else buckets.other += `<article class="kid-block"><h2>${esc(child.given_name)}</h2>${html}</article>`;
  }
  const meta = [board.canteen_name, board.updated_label ? `Aktualizováno ${board.updated_label}` : ""].filter(Boolean);
  return `${meta.length ? `<p class="page-meta">${meta.map((bit) => esc(bit)).join(" · ")}</p>` : ""}
    ${board.rule ? `<p class="rule">${esc(board.rule)}</p>` : ""}
    <p class="school-meta">Údaje i objednávky jdou rovnou do e-Jídelníčku. Zrušení i změna platí, jen dokud je jídelna pustí.</p>
    ${kidColumns(buckets)}`;
}

export function boardPage(board, { csrf, flash = "", school = null } = {}) {
  const schoolView = schoolPages(school, { build: BUILD });
  const sections = {
    ...schoolView,
    obedy: `${flash ? `<p class="flash flash-${flash.startsWith("chyba:") ? "bad" : "ok"}" role="status">${esc(flash.replace(/^chyba:/, ""))}</p>` : ""}${lunchPage(board, csrf)}`,
  };
  const nav = PAGES.map(([id, label]) => `<button type="button" class="drawer-link" data-page="${id}">${label}</button>`).join("");
  const pages = PAGES.map(([id, label]) => `<section class="page" id="page-${id}" data-page="${id}">
      <header class="page-head"><h1>${label}</h1></header>
      ${sections[id] || ""}
    </section>`).join("");
  return page("Škola a obědy", `<button type="button" class="menu-toggle" aria-expanded="false" aria-controls="drawer">Menu</button>
    <div class="drawer-backdrop" hidden></div>
    <nav id="drawer" class="drawer" aria-label="Stránky" inert>
      <p class="drawer-kicker">Přehled</p>
      ${nav}
      <a class="drawer-link drawer-away" href="/hesla">Uložit hesla</a>
    </nav>
    <main class="app">
      ${pages}
    </main>
    <script>
      (function () {
        var root = document.documentElement;
        var toggle = document.querySelector(".menu-toggle");
        var drawer = document.getElementById("drawer");
        var backdrop = document.querySelector(".drawer-backdrop");
        var pages = ["zpravy", "rozvrhy", "hodnoceni", "obedy", "platby", "debug"];
        function show(page, focusToggle) {
          if (pages.indexOf(page) < 0) page = "zpravy";
          root.dataset.page = page;
          drawer.querySelectorAll("[data-page]").forEach(function (link) {
            if (link.dataset.page === page) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
          });
          if (location.hash.replace(/^#/, "") !== page) history.replaceState(null, "", "#" + page);
          closeDrawer(focusToggle);
        }
        function openDrawer() {
          drawer.classList.add("is-open");
          drawer.removeAttribute("inert");
          backdrop.hidden = false;
          toggle.setAttribute("aria-expanded", "true");
          var current = drawer.querySelector("[aria-current='page']") || drawer.querySelector("[data-page]");
          if (current) current.focus();
        }
        function closeDrawer(focusToggle) {
          drawer.classList.remove("is-open");
          drawer.setAttribute("inert", "");
          backdrop.hidden = true;
          toggle.setAttribute("aria-expanded", "false");
          if (focusToggle) toggle.focus();
        }
        toggle.addEventListener("click", function () {
          if (drawer.classList.contains("is-open")) closeDrawer(false);
          else openDrawer();
        });
        backdrop.addEventListener("click", function () { closeDrawer(true); });
        drawer.addEventListener("click", function (event) {
          var button = event.target.closest("[data-page]");
          if (!button) return;
          show(button.dataset.page, true);
        });
        document.addEventListener("keydown", function (event) {
          if (event.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer(true);
        });
        window.addEventListener("hashchange", function () {
          var hash = location.hash.replace(/^#/, "");
          if (pages.indexOf(hash) >= 0 && root.dataset.page !== hash) show(hash, false);
        });
        document.querySelectorAll("form[data-confirm]").forEach(function (form) {
          form.addEventListener("submit", function (event) {
            if (!window.confirm(form.dataset.confirm)) { event.preventDefault(); return; }
            var button = form.querySelector("button");
            if (button) button.disabled = true;
          });
        });
        show(root.dataset.page || "zpravy", false);
      })();
    </script>`, PAGE_BOOT);
}

export function flashText(url, board) {
  const code = url.searchParams.get("zprava") || "";
  const problem = url.searchParams.get("kod") || "";
  const childId = Number(url.searchParams.get("dite"));
  const child = board?.children?.find((item) => item.visitor_id === childId);
  const name = child?.given_name || "";
  if (code === "objednano") return `${name} má oběd objednaný.`.trim();
  if (code === "zmeneno") return `${name} má objednávku změněnou.`.trim();
  if (code === "zruseno") return `${name} má objednávku zrušenou.`.trim();
  if (code === "chyba") return `chyba:${PROBLEMS[problem] || PROBLEMS.jidelna}`;
  return "";
}

export function problemText(code) {
  return PROBLEMS[code] || PROBLEMS.jidelna;
}
