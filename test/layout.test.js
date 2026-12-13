import assert from "node:assert/strict";
import test from "node:test";
import { childSide } from "../functions/_lib/kids.js";
import { obedyFragment, shellPage } from "../functions/_lib/render.js";
import { schoolPages } from "../functions/_lib/school-render.js";

function cell(visitorId, name, dish) {
  return {
    visitor_id: visitorId,
    child_name: name,
    tone: "ordered",
    status: "Objednáno",
    mains: [{ name: dish, selected: true }],
    extras: [],
    buttons: [],
    note: "",
  };
}

test("names land on the expected side", () => {
  assert.equal(childSide("Nikola", "Fedurca Nikola"), "nikola");
  assert.equal(childSide("Lily Nováková"), "lily");
  assert.equal(childSide("Nika"), "");
  assert.equal(childSide("Nikola a Lily"), "both");
});

test("the shell waits for one section and Nikola stays on the left", () => {
  const shell = shellPage();
  assert.equal(shell.includes('class="mast"'), false);
  assert.match(shell, /menu-dock/);
  assert.match(shell, /\/cast\//);
  assert.match(shell, /QUIET = 180000/);
  assert.match(shell, /armRetry/);
  assert.match(shell, /armQuiet/);
  assert.doesNotMatch(shell, /<h2>Nika<\/h2>/);
  const html = obedyFragment({
    empty: false,
    canteen_name: "Jídelna",
    updated_label: "ve čtvrtek",
    rule: "Do 16:00.",
    children: [
      { visitor_id: 2, given_name: "Lily", full_name: "Lily Nováková", class_label: "1.A", credit_label: "10 Kč", low_credit: false },
      { visitor_id: 1, given_name: "Nikola", full_name: "Fedurca Nikola", class_label: "6. třída", credit_label: "20 Kč", low_credit: true },
    ],
    still_open: [],
    weeks: [{
      key: "tento",
      title: "Tento týden",
      range_label: "1.–5. 12.",
      lead: "",
      score: "",
      rows: [{
        iso: "2026-12-01",
        weekday: "úterý",
        day_label: "1. 12.",
        is_today: false,
        cells: [cell(2, "Lily", "Rizoto"), cell(1, "Nikola", "Svíčková")],
      }],
    }],
  }, "abc", "");
  for (const label of ["Zprávy", "Rozvrhy", "Hodnocení", "Obědy", "Platby", "Debug info"]) {
    assert.match(shell, new RegExp(`>${label} <span class="badge"`));
  }
  assert.ok(html.indexOf("lunch-overview") < html.indexOf("Aktualizováno"));
  assert.match(html, /is-both/);
  assert.match(html, /oba/);
  const lunches = html;
  assert.ok(lunches.indexOf("kid-nikola") < lunches.indexOf("kid-lily"));
  const nika = lunches.slice(lunches.indexOf("kid-nikola"), lunches.indexOf("kid-lily"));
  assert.match(nika, /Svíčková/);
  assert.doesNotMatch(nika, /Rizoto/);
  assert.match(lunches.slice(lunches.indexOf("kid-lily")), /Rizoto/);
  const flashed = obedyFragment({
    empty: true, canteen_name: "", updated_label: "", rule: "", children: [], weeks: [], still_open: [],
  }, "abc", "Nikola má oběd objednaný.");
  assert.match(flashed, /Nikola má oběd objednaný/);
  assert.match(shell, /hashchange/);
});

test("lunch rows are white, pink, blue, or green", () => {
  const kid = (id, given) => ({
    visitor_id: id, given_name: given, full_name: given, class_label: "", credit_label: "1 Kč", low_credit: false,
  });
  const row = (label, nikola, lily) => ({
    weekday: label, day_label: label, iso: label, is_today: false,
    cells: [
      { visitor_id: 1, tone: nikola ? "ordered" : "open", status: "", mains: [], extras: [], buttons: [], note: "" },
      { visitor_id: 2, tone: lily ? "ordered" : "open", status: "", mains: [], extras: [], buttons: [], note: "" },
    ],
  });
  const html = obedyFragment({
    empty: false, canteen_name: "J", updated_label: "teď", rule: "", still_open: [],
    children: [kid(1, "Nikola"), kid(2, "Lily")],
    weeks: [{ key: "t", title: "Týden", range_label: "1", rows: [
      row("nikdo", false, false),
      row("jen-lily", false, true),
      row("jen-nikola", true, false),
      row("oba-dva", true, true),
    ] }],
  }, "abc", "");
  const toneBefore = (label) => html.slice(Math.max(0, html.indexOf(`${label} ${label}`) - 48), html.indexOf(`${label} ${label}`));
  assert.match(toneBefore("nikdo"), /is-none/);
  assert.match(toneBefore("jen-lily"), /is-lily/);
  assert.match(toneBefore("jen-nikola"), /is-nikola/);
  assert.match(toneBefore("oba-dva"), /is-both/);
});

test("school pages put Nikola on the left and Lily on the right", () => {
  const child = (name, subject) => ({
    id: name,
    name,
    days: [{ day: "Po", date: "1. 12.", today: false, lessons: [{ time: "8:00", subject }] }],
    grades: [],
    absences: [],
    absenceSummary: [],
  });
  const pages = schoolPages({
    calls: [{ at: "18:00:00", where: "Edookit", method: "GET", url: "https://zsmsene.edookit.net/timetable/", status: 200, ok: true, ms: 12, note: "" }],
    data: {
      school: "ZŠ Mšené",
      base: "https://zsmsene.edookit.net",
      week: "Týden",
      payments: [
        { title: "Družina", amount: "100 Kč", children: ["Lily Nováková"], unpaid: true, due: "", status: "Nezaplaceno", tag: "", details: [] },
        { title: "Sešit", amount: "20 Kč", children: ["Fedurca Nikola"], unpaid: false, due: "", status: "Zaplaceno", tag: "", details: [] },
      ],
      messages: [
        { title: "Pro Nikolu", sender: "Učitel", when: "dnes", preview: "nikola-text", unread: true, people: ["Fedurca Nikola"] },
        { title: "Pro Lily", sender: "Učitel", when: "dnes", preview: "lily-text", unread: false, people: ["Lily Nováková"] },
        { title: "Pro obě", sender: "Škola", when: "dnes", preview: "společné", unread: false, people: ["Já"] },
      ],
      children: [child("Lily Nováková 1.A", "Hudebka"), child("Fedurca Nikola 6.B", "Matematika")],
    },
  });
  for (const key of ["zpravy", "rozvrhy", "hodnoceni", "platby"]) {
    assert.ok(pages[key].indexOf("kid-nikola") < pages[key].indexOf("kid-lily"), key);
  }
  const messagesNika = pages.zpravy.slice(pages.zpravy.indexOf("kid-nikola"), pages.zpravy.indexOf("kid-lily"));
  assert.match(messagesNika, /nikola-text/);
  assert.doesNotMatch(messagesNika, /lily-text/);
  assert.match(pages.zpravy, /Společné/);
  assert.match(pages.zpravy, /společné/);
  const scheduleNika = pages.rozvrhy.slice(pages.rozvrhy.indexOf("kid-nikola"), pages.rozvrhy.indexOf("kid-lily"));
  assert.match(scheduleNika, /Matematika/);
  assert.doesNotMatch(scheduleNika, /Hudebka/);
  const payLily = pages.platby.slice(pages.platby.indexOf("kid-lily"));
  assert.match(payLily, /Družina/);
  assert.match(pages.debug, /Volání/);
  assert.match(pages.debug, /timetable/);
});
