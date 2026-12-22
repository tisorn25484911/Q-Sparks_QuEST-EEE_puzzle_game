// Shared pieces for the two Marble Gate decks: sizes, image placement, numbered callouts and legends.
'use strict';
const path = require('path');
const fs = require('fs');

const IMG = path.join(__dirname, 'img');
const DIMS = JSON.parse(fs.readFileSync(path.join(IMG, 'dims.json'), 'utf8'));
const BOX = JSON.parse(fs.readFileSync(path.join(IMG, 'boxes.json'), 'utf8'));
const SW = 13.333, SH = 7.5;

// The capture scripts save large captures as JPEG and small ones as PNG, so a name may arrive with either ending.
const resolve = name => fs.existsSync(path.join(IMG, name)) ? name : [name.replace(/\.png$/, '.jpg'), name.replace(/\.jpg$/, '.png')].find(n => fs.existsSync(path.join(IMG, n))) || name;
const img = name => path.join(IMG, resolve(name));

// Fit an image inside maxW x maxH, keeping its aspect ratio.
function fit(name, maxW, maxH) {
  const [pw, ph] = DIMS[resolve(name)];
  const r = pw / ph;
  let w = maxW, h = maxW / r;
  if (h > maxH) { h = maxH; w = maxH * r; }
  return {w, h};
}

// Place a screen capture with a soft shadow. Returns the placement and a mapper from CSS px to slide inches.
function shot(slide, name, x, y, maxW, maxH, opts = {}) {
  const {w, h} = fit(name, maxW, maxH);
  const box = BOX[name.replace(/\.(png|jpg)$/, '')];
  slide.addImage({
    path: img(name), x, y, w, h, altText: opts.alt || '', objectName: opts.objectName || name,
    shadow: {type: 'outer', color: '0B1218', blur: 10, offset: 4, angle: 90, opacity: 0.45}
  });
  const cssW = box ? box.W : DIMS[resolve(name)][0] / 2, cssH = box ? box.H : DIMS[resolve(name)][1] / 2;
  const at = (cx, cy) => ({x: x + cx * (w / cssW), y: y + cy * (h / cssH)});
  return {x, y, w, h, box, at};
}

// A numbered callout centred on (cx, cy), in inches.
function marker(pres, slide, n, cx, cy, d = 0.34, C) {
  slide.addShape(pres.shapes.OVAL, {
    x: cx - d / 2, y: cy - d / 2, w: d, h: d, fill: {color: C.accent3}, line: {color: C.background1, width: 1.5},
    objectName: `Callout ${n}`
  });
  slide.addText(String(n), {
    x: cx - d / 2, y: cy - d / 2, w: d, h: d, align: 'center', valign: 'middle', margin: 0,
    fontSize: d > 0.32 ? 13 : 12, bold: true, color: C.text1, isTextBox: true, objectName: `Callout ${n} number`
  });
}

// A legend: numbered rows with a bold label and a short description.
// items: [{label, text}]; colours: {label, text}; rowGap in inches.
function legend(pres, slide, items, x, y, w, C, colours, opts = {}) {
  const rowH = opts.rowH || 0.86, d = opts.d || 0.34, gap = opts.gap || 0.14, labelSize = opts.labelSize || 16, textSize = opts.textSize || 14;
  items.forEach((it, i) => {
    const top = y + i * (rowH + gap);
    marker(pres, slide, it.n || i + 1, x + d / 2, top + d / 2 + 0.02, d, C);
    slide.addText([
      {text: it.label, options: {bold: true, fontSize: labelSize, color: colours.label, breakLine: true}},
      {text: it.text, options: {fontSize: textSize, color: colours.text}}
    ], {x: x + d + 0.16, y: top - 0.04, w: w - d - 0.16, h: rowH, valign: 'top', margin: 0, isTextBox: true, paraSpaceAfter: 2, objectName: `Legend ${i + 1}`});
  });
}

module.exports = {SW, SH, IMG, DIMS, BOX, img, fit, shot, marker, legend};
