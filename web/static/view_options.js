// What the list of boards shows: the ↑↓ arrows, the FIDE IDs and the full
// names. On a phone the list starts short, so a team fits in one screenshot:
// the grip moves the players, and the IDs mean nothing to the club. stored is
// what the user chose on this device, as saved in localStorage, or null
"use strict";
const VIEW_PARTS = ["arrows", "ids", "names"];

function viewOptions(stored, narrow) {
  let chosen = {};
  try {
    chosen = JSON.parse(stored) ?? {};
  } catch {
    // A broken value counts as nothing chosen
  }
  if (typeof chosen !== "object" || Array.isArray(chosen)) chosen = {};
  return Object.fromEntries(VIEW_PARTS.map(
    (part) => [part, typeof chosen[part] === "boolean" ? chosen[part] : !narrow]));
}

if (typeof module !== "undefined") module.exports = {VIEW_PARTS, viewOptions};
