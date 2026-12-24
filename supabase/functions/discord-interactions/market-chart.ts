type HistoryPoint = { day: string; median: number; low: number; high: number };

const FONT: Record<string, string[]> = {
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
};

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function deflate(bytes: Uint8Array) {
  // CompressionStream("deflate") is zlib-wrapped, which is what PNG IDAT expects.
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out[4] = type.charCodeAt(0);
  out[5] = type.charCodeAt(1);
  out[6] = type.charCodeAt(2);
  out[7] = type.charCodeAt(3);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

async function encodePng(width: number, height: number, rgba: Uint8Array) {
  const raw = new Uint8Array((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  }
  const zlib = await deflate(raw);
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib),
    chunk("IEND", new Uint8Array()),
  ];
  const png = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}

function setPixel(rgba: Uint8Array, width: number, height: number, x: number, y: number, color: [number, number, number], alpha = 255) {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  const i = (y * width + x) * 4;
  const src = alpha / 255;
  rgba[i] = Math.round(color[0] * src + rgba[i] * (1 - src));
  rgba[i + 1] = Math.round(color[1] * src + rgba[i + 1] * (1 - src));
  rgba[i + 2] = Math.round(color[2] * src + rgba[i + 2] * (1 - src));
  rgba[i + 3] = 255;
}

function drawLine(rgba: Uint8Array, width: number, height: number, x0: number, y0: number, x1: number, y1: number, color: [number, number, number]) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    setPixel(rgba, width, height, x, y, color);
    setPixel(rgba, width, height, x + 1, y, color);
    setPixel(rgba, width, height, x, y + 1, color);
  }
}

function drawText(rgba: Uint8Array, width: number, height: number, text: string, x: number, y: number, color: [number, number, number], scale = 2) {
  let cursor = x;
  for (const raw of text) {
    const glyph = FONT[raw] || FONT[raw.toUpperCase()] || FONT[" "];
    for (let row = 0; row < glyph.length; row++) {
      for (let col = 0; col < glyph[row].length; col++) {
        if (glyph[row][col] !== "1") continue;
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) setPixel(rgba, width, height, cursor + col * scale + dx, y + row * scale + dy, color);
        }
      }
    }
    cursor += 6 * scale;
  }
}

function labelPrice(value: number) {
  if (!Number.isFinite(value)) return "-";
  if (value >= 100) return `${value.toFixed(0)}d`;
  if (value >= 10) return `${value.toFixed(1)}d`;
  if (value >= 1) return `${value.toFixed(2)}d`;
  if (value === 0) return "0d";
  return `${Number(value.toPrecision(2))}d`;
}

function monthDay(day: string) {
  const date = new Date(`${day}T00:00:00Z`);
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  return `${months[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

export async function renderMarketChart(sell: HistoryPoint[], buy: HistoryPoint[]) {
  const series = [
    { name: "SELL", color: [127, 179, 90] as [number, number, number], pts: sell },
    { name: "BUY", color: [217, 164, 65] as [number, number, number], pts: buy },
  ].filter((entry) => entry.pts.length);
  const all = series.flatMap((entry) => entry.pts);
  if (!all.length) return null;
  const width = 720;
  const height = 300;
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = 43;
    rgba[i + 1] = 45;
    rgba[i + 2] = 49;
    rgba[i + 3] = 255;
  }
  const days = [...new Set(all.map((point) => point.day))].sort();
  let lo = Math.min(...all.map((point) => point.low));
  let hi = Math.max(...all.map((point) => point.high));
  const pad = (hi - lo) * 0.12 || hi * 0.1 || 1;
  lo = Math.max(0, lo - pad);
  hi += pad;
  const yLabels = [0, 1, 2, 3, 4].map((i) => labelPrice(lo + ((hi - lo) * i) / 4));
  const left = Math.max(78, 14 + Math.max(...yLabels.map((label) => label.length)) * 12);
  const right = 18;
  const top = 40;
  const bottom = 40;
  const t0 = Date.parse(`${days[0]}T00:00:00Z`);
  const span = Math.max(Date.parse(`${days[days.length - 1]}T00:00:00Z`) - t0, 86400000);
  const xOf = (day: string) => left + (days.length === 1 ? (width - left - right) / 2 : ((Date.parse(`${day}T00:00:00Z`) - t0) / span) * (width - left - right));
  const yOf = (value: number) => top + (1 - (value - lo) / (hi - lo || 1)) * (height - top - bottom);
  for (let i = 0; i <= 4; i++) {
    const value = lo + ((hi - lo) * i) / 4;
    const y = Math.round(yOf(value));
    drawLine(rgba, width, height, left, y, width - right, y, [58, 62, 55]);
    const label = yLabels[i];
    drawText(rgba, width, height, label, left - 8 - label.length * 12, y - 7, [200, 204, 196]);
  }
  const ticks = Math.min(4, days.length);
  const tickDays = [...new Set(Array.from({ length: ticks }, (_, i) => days[Math.round((i * (days.length - 1)) / Math.max(1, ticks - 1))]))];
  const ordered = tickDays.length <= 2 ? tickDays : [tickDays[0], tickDays[tickDays.length - 1], ...tickDays.slice(1, -1)];
  const placed: Array<{ start: number; end: number }> = [];
  for (const day of ordered) {
    const label = monthDay(day);
    const labelWidth = label.length * 12;
    let x = Math.round(xOf(day) - labelWidth / 2);
    if (day === days[0] && days.length > 1) x = Math.round(xOf(day));
    if (day === days[days.length - 1] && days.length > 1) x = Math.round(xOf(day) - labelWidth);
    x = Math.max(4, Math.min(x, width - 4 - labelWidth));
    const start = x;
    const end = x + labelWidth;
    if (placed.some((slot) => start < slot.end + 8 && end > slot.start - 8)) continue;
    placed.push({ start, end });
    drawText(rgba, width, height, label, x, height - 26, [200, 204, 196]);
  }
  for (const entry of series) {
    if (entry.pts.length > 1) {
      for (let i = 1; i < entry.pts.length; i++) {
        const prev = entry.pts[i - 1];
        const next = entry.pts[i];
        const x0 = Math.round(xOf(prev.day));
        const x1 = Math.round(xOf(next.day));
        const steps = Math.max(Math.abs(x1 - x0), 1);
        for (let step = 0; step <= steps; step++) {
          const t = step / steps;
          const x = Math.round(x0 + (x1 - x0) * t);
          const yTop = Math.round(yOf(prev.high + (next.high - prev.high) * t));
          const yBot = Math.round(yOf(prev.low + (next.low - prev.low) * t));
          for (let y = Math.min(yTop, yBot); y <= Math.max(yTop, yBot); y++) setPixel(rgba, width, height, x, y, entry.color, 48);
        }
      }
    }
    for (let i = 1; i < entry.pts.length; i++) {
      const prev = entry.pts[i - 1];
      const next = entry.pts[i];
      drawLine(rgba, width, height, Math.round(xOf(prev.day)), Math.round(yOf(prev.median)), Math.round(xOf(next.day)), Math.round(yOf(next.median)), entry.color);
    }
    for (const point of entry.pts) {
      const x = Math.round(xOf(point.day));
      const y = Math.round(yOf(point.median));
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setPixel(rgba, width, height, x + dx, y + dy, entry.color);
    }
  }
  if (series.some((entry) => entry.name === "SELL")) drawText(rgba, width, height, "SELL", 16, 10, [127, 179, 90]);
  if (series.some((entry) => entry.name === "BUY")) drawText(rgba, width, height, "BUY", series.some((entry) => entry.name === "SELL") ? 88 : 16, 10, [217, 164, 65]);
  return encodePng(width, height, rgba);
}

export function historyPoints(rows: Array<Record<string, unknown>>, side: string): HistoryPoint[] {
  return rows
    .filter((row) => String(row.side || "") === side && Number.isFinite(Number(row.median)))
    .map((row) => ({
      day: String(row.day || "").slice(0, 10),
      median: Number(row.median),
      low: Number(row.low ?? row.median),
      high: Number(row.high ?? row.median),
    }))
    .filter((row) => row.day)
    .sort((a, b) => a.day.localeCompare(b.day));
}
