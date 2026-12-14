// Run with: node --test "web/tests/*.test.js"
"use strict";
const assert = require("node:assert");
const {test} = require("node:test");
const {viewOptions} = require("../static/view_options.js");

const ALL = {arrows: true, ids: true, names: true};
const NONE = {arrows: false, ids: false, names: false};

test("with nothing chosen, short on a phone and full on a wider screen", () => {
  assert.deepEqual(viewOptions(null, true), NONE);
  assert.deepEqual(viewOptions(null, false), ALL);
});

test("what was chosen wins over the screen", () => {
  assert.deepEqual(viewOptions('{"arrows": true, "ids": false, "names": true}', true),
                   {arrows: true, ids: false, names: true});
  assert.deepEqual(viewOptions('{"arrows": false, "ids": false, "names": false}', false), NONE);
});

test("a part not chosen follows the screen", () => {
  assert.deepEqual(viewOptions('{"ids": true}', true), {arrows: false, ids: true, names: false});
});

test("broken or strange values count as nothing chosen", () => {
  for (const stored of ["{", "null", "[true]", "7", '"yes"', '{"arrows": "no"}']) {
    assert.deepEqual(viewOptions(stored, true), NONE, stored);
  }
});
