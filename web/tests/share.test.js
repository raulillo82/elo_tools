// Run with: node --test "web/tests/*.test.js"
"use strict";
const assert = require("node:assert");
const {test} = require("node:test");
// share.js uses these as the browser does, from the other files
Object.assign(globalThis, require("../static/elo_change.js"), require("../static/board_moves.js"));
const {shareRows, shareText, wrapText, fitText} = require("../static/share.js");

const WORDS = {noElo: "sin ELO", newRating: "nuevo", inactive: "inactivo"};

test("rows have the board, the change since January and the range", () => {
  const team = [{id: 1, name: "Rey, Ana", rating: 1884}, {id: 2, name: "Dama, Jon", rating: 1840},
                {id: 3, name: "Torre, Eva", rating: 1700, inactive: true}];
  const januaries = new Map([[1, 1842], [2, 1861], [3, null]]);
  const rows = shareRows(team, januaries, 50);
  assert.deepEqual(rows[0], {board: 1, name: "Rey, Ana", rating: 1884, change: {kind: "up", text: "+42"},
                             range: {first: 1, last: 2}, inactive: false});
  assert.deepEqual(rows[1].change, {kind: "down", text: "−21"});
  assert.deepEqual(rows[2], {board: 3, name: "Torre, Eva", rating: 1700, change: {kind: "new", text: null},
                             range: null, inactive: true});
});

test("no change without January, and no ranges when the order is wrong", () => {
  const team = [{id: 1, name: "A", rating: 1700}, {id: null, name: "B", rating: null},
                {id: 3, name: "C", rating: 1900}];
  const rows = shareRows(team, new Map(), 50);
  assert.ok(rows.every((row) => row.change === null && row.range === null));
  assert.equal(rows[1].rating, null);
});

test("text for WhatsApp, with marks for the changes and the notes in italics", () => {
  const rows = [
    {board: 1, name: "Rey, Ana", rating: 1884, change: {kind: "up", text: "+42"}, range: {first: 1, last: 2},
     inactive: false},
    {board: 2, name: "Dama, Jon", rating: 1840, change: {kind: "down", text: "−21"}, range: null,
     inactive: false},
    {board: 3, name: "Torre, Eva", rating: 1700, change: {kind: "new", text: null}, range: null,
     inactive: true},
    {board: 4, name: "Peón, Iker", rating: 1650, change: {kind: "same", text: "0"}, range: null,
     inactive: false},
    {board: 5, name: "Alfil, Ane", rating: null, change: null, range: null, inactive: false},
  ];
  assert.equal(shareText(rows, {title: "Laudio A", notes: ["Lista FIDE de diciembre de 2026."], words: WORDS}),
               ["*Laudio A*",
                "1. Rey, Ana · 1884 (🟢 +42) · ↕ 1–2",
                "2. Dama, Jon · 1840 (🔴 −21)",
                "3. Torre, Eva · 1700 (nuevo) · inactivo",
                "4. Peón, Iker · 1650 (0)",
                "5. Alfil, Ane · sin ELO",
                "",
                "_Lista FIDE de diciembre de 2026._"].join("\n"));
});

test("without notes there's no empty line at the end", () => {
  const rows = [{board: 1, name: "A", rating: 1500, change: null, range: null, inactive: false}];
  assert.equal(shareText(rows, {title: "T", notes: [], words: WORDS}), "*T*\n1. A · 1500");
});

// A pretend canvas where each character is 10 points wide
const context = {measureText: (text) => ({width: text.length * 10})};

test("long notes break between words", () => {
  assert.deepEqual(wrapText(context, "uno dos tres cuatro", 80), ["uno dos", "tres", "cuatro"]);
  assert.deepEqual(wrapText(context, "corto", 80), ["corto"]);
});

test("long names are cut with an ellipsis", () => {
  assert.equal(fitText(context, "Corto", 100), "Corto");
  assert.equal(fitText(context, "Osuna Sanchez-Infante, Raul", 100), "Osuna San…");
});
