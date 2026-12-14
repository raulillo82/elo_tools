// The lineup to show the club: as a picture or as text for WhatsApp. It has
// what the list of boards shows, without its buttons. Uses eloChange,
// orderIsRight and boardRange, from the other files
"use strict";

// One row per board: {board, name, rating, change, range, inactive}. change
// is what eloChange gives, and range is null when the player can't move
function shareRows(team, januaries, margin) {
  const ratings = team.map((player) => player.rating ?? null);
  const right = orderIsRight(ratings, margin); // Otherwise the ranges mean nothing
  return team.map((player, index) => {
    const range = right ? boardRange(ratings, index, margin) : null;
    const known = player.id && januaries.has(player.id);
    return {
      board: index + 1, name: player.name, rating: player.rating ?? null,
      change: known ? eloChange(player.rating, januaries.get(player.id)) : null,
      range: range && range.first < range.last ? range : null,
      inactive: Boolean(player.inactive),
    };
  });
}

// "(+42)", or "(nuevo)" with the word given. Empty without a change
function changeLabel(change, words) {
  return change ? `(${change.text ?? words.newRating})` : "";
}

const MARKS = {up: "🟢 ", down: "🔴 "};

// For WhatsApp: *bold* title, one line per board, and the notes in _italics_
function shareText(rows, {title, notes, words}) {
  const lines = rows.map((row) => {
    let rating = String(row.rating ?? words.noElo);
    if (row.change) rating += ` (${MARKS[row.change.kind] ?? ""}${row.change.text ?? words.newRating})`;
    const parts = [`${row.board}. ${row.name}`, rating];
    if (row.range) parts.push(`↕ ${row.range.first}–${row.range.last}`);
    if (row.inactive) parts.push(words.inactive);
    return parts.join(" · ");
  });
  return [`*${title}*`, ...lines, ...(notes.length ? ["", ...notes.map((note) => `_${note}_`)] : [])]
    .join("\n");
}

// The text cut with "…" until it fits in width
function fitText(context, text, width) {
  if (context.measureText(text).width <= width) return text;
  let end = text.length;
  while (end > 1 && context.measureText(`${text.slice(0, end)}…`).width > width) end -= 1;
  return `${text.slice(0, end).trimEnd()}…`;
}

// Notes broken into lines that fit in width
function wrapText(context, text, width) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line ? `${line} ${word}` : word;
    if (line && context.measureText(longer).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Always light: it's read in chats, on any background
const PAPER = {back: "#fff", stripe: "#f3f5f7", ink: "#1f2933", muted: "#52606d", line: "#d5dbe1",
               up: "#1b7a43", down: "#b3261e", warn: "#8a5a00"};
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

// A canvas with the lineup, twice as sharp as its size in points
function drawLineup(rows, {title, notes, warning, words}) {
  const scale = 2, width = 640, pad = 24, rowHeight = 44, gap = 16;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const font = (size, weight = 400) => { context.font = `${weight} ${size}px ${FONT}`; };
  // Columns on the right, as wide as their longest text
  const widest = (texts) => Math.max(0, ...texts.map((text) => context.measureText(text).width));
  font(17, 600);
  const ratingWidth = widest(rows.map((row) => String(row.rating ?? words.noElo)));
  const changeWidth = widest(rows.map((row) => changeLabel(row.change, words)));
  font(15);
  const rangeWidth = widest(rows.map((row) => (row.range ? `↕ ${row.range.first}–${row.range.last}` : "")));
  const rangeX = width - pad - rangeWidth;
  const changeX = rangeX - (rangeWidth ? gap : 0) - changeWidth;
  const ratingRight = changeX - (changeWidth ? 8 : 0);
  const nameX = pad + 40;
  const nameWidth = ratingRight - ratingWidth - gap - nameX;
  font(14);
  const noteLines = notes.flatMap((note) => wrapText(context, note, width - 2 * pad));
  const warningLines = warning ? wrapText(context, warning, width - 2 * pad) : [];
  const tableTop = pad + 40;
  const notesTop = tableTop + rows.length * rowHeight + 18;
  const height = notesTop + (noteLines.length + warningLines.length) * 20 + pad - 4;

  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);
  context.fillStyle = PAPER.back;
  context.fillRect(0, 0, width, height);
  context.textBaseline = "middle";
  font(24, 700);
  context.fillStyle = PAPER.ink;
  context.fillText(fitText(context, title, width - 2 * pad), pad, pad + 14);

  rows.forEach((row, index) => {
    const top = tableTop + index * rowHeight;
    const middle = top + rowHeight / 2;
    if (index % 2 === 0) {
      context.fillStyle = PAPER.stripe;
      context.fillRect(pad - 8, top, width - 2 * pad + 16, rowHeight);
    }
    font(18, 700);
    context.fillStyle = PAPER.ink;
    context.textAlign = "right";
    context.fillText(String(row.board), nameX - 14, middle);
    context.textAlign = "left";
    font(17);
    const name = row.inactive ? `${row.name} · ${words.inactive}` : row.name;
    context.fillText(fitText(context, name, nameWidth), nameX, middle);
    font(17, 600);
    context.textAlign = "right";
    context.fillStyle = row.rating === null ? PAPER.muted : PAPER.ink;
    context.fillText(String(row.rating ?? words.noElo), ratingRight, middle);
    context.textAlign = "left";
    if (row.change) {
      font(17, row.change.kind === "up" || row.change.kind === "down" ? 600 : 400);
      context.fillStyle = PAPER[row.change.kind] ?? PAPER.muted;
      context.fillText(changeLabel(row.change, words), changeX, middle);
    }
    if (row.range) {
      font(15);
      context.fillStyle = PAPER.muted;
      context.fillText(`↕ ${row.range.first}–${row.range.last}`, rangeX, middle);
    }
  });

  font(14);
  let y = notesTop + 10;
  context.fillStyle = PAPER.warn;
  for (const line of warningLines) { context.fillText(line, pad, y); y += 20; }
  context.fillStyle = PAPER.muted;
  for (const line of noteLines) { context.fillText(line, pad, y); y += 20; }
  return canvas;
}

if (typeof module !== "undefined") module.exports = {shareRows, shareText, wrapText, fitText};
