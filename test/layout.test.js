import assert from "node:assert/strict";
import test from "node:test";
import { childSide } from "../functions/_lib/kids.js";
import { boardPage } from "../functions/_lib/render.js";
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
  assert.equal(childSide("Nika", "Nika Nováková"), "nika");
  assert.equal(childSide("Lily Nováková"), "lily");
  assert.equal(childSide("Nikola"), "");
  assert.equal(childSide("Nika a Lily"), "both");
});

test("the board drops the header and keeps Nika on the left", () => {
  const html = boardPage({
    empty: false,
    canteen_name: "Jídelna",
    updated_label: "ve čtvrtek",
    rule: "Do 16:00.",
    children: [
      { visitor_id: 2, given_name: "Lily", full_name: "Lily Nováková", class_label: "1.A", credit_label: "10 Kč", low_credit: false },
      { visitor_id: 1, given_name: "Nika", full_name: "Nika Nováková", class_label: "3.B", credit_label: "20 Kč", low_credit: true },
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
        cells: [cell(2, "Lily", "Rizoto"), cell(1, "Nika", "Svíčková")],
      }],
    }],
  }, { csrf: "abc", flash: "", school: null });
  assert.equal(html.includes('class="mast"'), false);
  for (const label of ["Zprávy", "Rozvrhy", "Hodnocení", "Obědy", "Platby", "Debug info"]) {
    assert.match(html, new RegExp(`>${label}<`));
  }
  const lunches = html.slice(html.indexOf('id="page-obedy"'), html.indexOf('id="page-platby"'));
  assert.ok(lunches.indexOf("kid-nika") < lunches.indexOf("kid-lily"));
  const nika = lunches.slice(lunches.indexOf("kid-nika"), lunches.indexOf("kid-lily"));
  assert.match(nika, /Svíčková/);
  assert.doesNotMatch(nika, /Rizoto/);
  assert.match(lunches.slice(lunches.indexOf("kid-lily")), /Rizoto/);
  const flashed = boardPage({
    empty: true, canteen_name: "", updated_label: "", rule: "", children: [], weeks: [], still_open: [],
  }, { csrf: "abc", flash: "Nika má oběd objednaný.", school: null });
  const obedy = flashed.slice(flashed.indexOf('id="page-obedy"'), flashed.indexOf('id="page-platby"'));
  assert.match(obedy, /Nika má oběd objednaný/);
  assert.match(flashed, /hashchange/);
});

test("school pages put Nika on the left and Lily on the right", () => {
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
        { title: "Sešit", amount: "20 Kč", children: ["Nika Nováková"], unpaid: false, due: "", status: "Zaplaceno", tag: "", details: [] },
      ],
      messages: [
        { title: "Pro Niku", sender: "Učitel", when: "dnes", preview: "nika-text", unread: true, people: ["Nika Nováková"] },
        { title: "Pro Lily", sender: "Učitel", when: "dnes", preview: "lily-text", unread: false, people: ["Lily Nováková"] },
        { title: "Pro obě", sender: "Škola", when: "dnes", preview: "společné", unread: false, people: ["Já"] },
      ],
      children: [child("Lily Nováková 1.A", "Hudebka"), child("Nika Nováková 3.B", "Matematika")],
    },
  });
  for (const key of ["zpravy", "rozvrhy", "hodnoceni", "platby"]) {
    assert.ok(pages[key].indexOf("kid-nika") < pages[key].indexOf("kid-lily"), key);
  }
  const messagesNika = pages.zpravy.slice(pages.zpravy.indexOf("kid-nika"), pages.zpravy.indexOf("kid-lily"));
  assert.match(messagesNika, /nika-text/);
  assert.doesNotMatch(messagesNika, /lily-text/);
  assert.match(pages.zpravy, /Společné/);
  assert.match(pages.zpravy, /společné/);
  const scheduleNika = pages.rozvrhy.slice(pages.rozvrhy.indexOf("kid-nika"), pages.rozvrhy.indexOf("kid-lily"));
  assert.match(scheduleNika, /Matematika/);
  assert.doesNotMatch(scheduleNika, /Hudebka/);
  const payLily = pages.platby.slice(pages.platby.indexOf("kid-lily"));
  assert.match(payLily, /Družina/);
  assert.match(pages.debug, /Volání/);
  assert.match(pages.debug, /timetable/);
});
