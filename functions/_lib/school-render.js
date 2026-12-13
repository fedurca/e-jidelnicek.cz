import { renderCalls } from "./calls.js";
import { childSide, kidColumns } from "./kids.js";

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function paymentCard(item) {
  const who = item.children.join(", ");
  const details = item.unpaid
    ? `<div class="school-details">${item.details.map((detail) => `<span>${esc(detail.label)}: ${esc(detail.value)}</span>`).join("")}</div>`
    : "";
  return `<article class="school-card${item.unpaid ? " is-unpaid" : ""}">
    <div class="school-row"><strong>${esc(item.title)}</strong><span>${esc(item.amount)}</span></div>
    <p class="school-meta">${esc(who)}${item.due ? ` · ${esc(item.due)}` : ""}${item.status && !item.unpaid ? ` · ${esc(item.status)}` : ""}</p>
    ${item.unpaid ? `<p class="school-meta"><span class="pill pill-bad">${esc(item.status)}</span>${item.tag ? ` <span class="pill">${esc(item.tag)}</span>` : ""}</p>${details}` : ""}
  </article>`;
}

function scheduleBody(child) {
  const days = child.days.length
    ? `<div class="school-days">${child.days.map((day) => `<section class="school-day${day.today ? " is-today" : ""}">
        <h3>${esc(day.day)} <span>${esc(day.date)}${day.today ? " · dnes" : ""}</span></h3>
        ${day.lessons.map((lesson) => `<p><time>${esc(lesson.time)}</time> ${esc(lesson.subject)}</p>`).join("")}
      </section>`).join("")}</div>`
    : `<p class="school-meta">Rozvrh pro tento týden se nepodařilo přečíst.</p>`;
  return `<p class="kid-meta">${esc(child.name)}</p>${days}`;
}

function gradesBody(child, base) {
  const grades = child.grades.length
    ? child.grades.map((grade) => `<div class="school-line">
        <strong>${esc(grade.subject)}</strong> <span class="school-meta">${esc(grade.code)}</span>
        <p class="school-meta">${esc(grade.teacher)}${grade.attendance.length ? ` · ${esc(grade.attendance.join(" · "))}` : ""}</p>
        <p class="marks">${grade.marks.map((mark) => `<span title="${esc(mark.title)}">${esc(mark.value)}</span>`).join("")}</p>
      </div>`).join("")
    : `<p class="school-meta">Hodnocení zatím není k dispozici.</p>`;
  const chips = child.absenceSummary.flatMap((period) => period.counts.map((count) => `<span class="pill">${esc(period.label)}: ${esc(count.kind)} ${esc(count.count)}</span>`)).join("");
  const absences = child.absences.length
    ? child.absences.map((absence) => `<div class="school-line"><strong>${esc(absence.day)}</strong><p class="school-meta">${esc(absence.missed)}${absence.reason ? ` · ${esc(absence.reason)}` : ""}</p></div>`).join("")
    : (chips ? "" : `<p class="school-meta">Žádné absence v tomto období.</p>`);
  return `<p class="kid-meta">${esc(child.name)}</p>
    <div class="school-head"><h3>Známky</h3><a href="${esc(base)}/evaluation/?studentToShow=${esc(child.id)}">V Edookitu</a></div>
    ${grades}
    <div class="school-head"><h3>Absence</h3><a href="${esc(base)}/attendance/excused?studentToShow=${esc(child.id)}">V Edookitu</a></div>
    ${chips ? `<p class="school-pills">${chips}</p>` : ""}
    ${absences}`;
}

function messageCard(message) {
  return `<article class="school-card${message.unread ? " is-unread" : ""}">
    <div class="school-row"><strong>${esc(message.title)}</strong><span class="school-meta">${esc(message.when)}</span></div>
    <p class="school-meta">${esc(message.sender)}${message.people.length ? ` · ${esc(message.people.join(", "))}` : ""}</p>
    ${message.preview ? `<p>${esc(message.preview)}</p>` : ""}
  </article>`;
}

function bucketsFor(items, namesOf, render) {
  const buckets = { nikola: "", lily: "", other: "", shared: "" };
  for (const item of items) {
    const side = childSide(...namesOf(item));
    const html = render(item);
    if (side === "nikola") buckets.nikola += html;
    else if (side === "lily") buckets.lily += html;
    else if (side === "both") buckets.shared += html;
    else buckets.shared += html;
  }
  return buckets;
}

function childBuckets(children, render) {
  const buckets = { nikola: "", lily: "", other: "" };
  for (const child of children) {
    const side = childSide(child.name);
    const html = render(child);
    if (side === "nikola" || side === "lily") buckets[side] += html;
    else buckets.other += `<article class="kid-block"><h2>${esc(child.name)}</h2>${html}</article>`;
  }
  return buckets;
}

function problemText(school) {
  if (!school) return `<section class="panel"><p>Školní údaje se nenačetly.</p></section>`;
  if (school.missing) {
    return `<section class="panel"><p>Rozvrh, platby, zprávy a hodnocení se načtou, až budou v nastavení oba přístupové kódy do Edookitu.</p></section>`;
  }
  if (school.error) return `<section class="panel"><p>${esc(school.error)}</p></section>`;
  return "";
}

function pageMeta(data) {
  const bits = [data.school, data.week].filter(Boolean);
  return bits.length ? `<p class="page-meta">${bits.map((bit) => esc(bit)).join(" · ")}</p>` : "";
}

export function schoolPages(school, { build = "" } = {}) {
  const calls = renderCalls(school?.calls);
  const problem = problemText(school);
  const debug = `${build ? `<p class="page-meta">Nasazení ${esc(build)}</p>` : ""}${school?.data ? "" : problem}${calls || `<p class="school-meta">Žádné volání.</p>`}`;
  if (!school?.data) {
    return { zpravy: problem, rozvrhy: problem, hodnoceni: problem, platby: problem, debug };
  }
  const data = school.data;
  const meta = pageMeta(data);
  const messages = bucketsFor(data.messages, (message) => message.people, messageCard);
  const payments = bucketsFor(data.payments, (item) => item.children, paymentCard);
  const schedules = childBuckets(data.children, scheduleBody);
  const grades = childBuckets(data.children, (child) => gradesBody(child, data.base));
  const due = data.payments.some((item) => item.unpaid)
    ? ""
    : `<p class="school-meta">Nic nevisí k zaplacení.</p>`;
  return {
    zpravy: `${meta}<p class="school-head"><a href="${esc(data.base)}/overview/updates">Schránka v Edookitu</a></p>${kidColumns(messages)}`,
    rozvrhy: `${meta}${kidColumns(schedules)}`,
    hodnoceni: `${meta}${kidColumns(grades)}`,
    platby: `${meta}<p class="school-head"><a href="${esc(data.base)}/payments/">Otevřít v Edookitu</a></p>${due}${kidColumns(payments)}`,
    debug,
  };
}
