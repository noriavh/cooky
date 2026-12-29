// Dessine les icônes de l'application installée dans public/icons (nécessite rsvg-convert).
//   node scripts/app-icons.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { icons } from 'lucide-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const deep = '#17402B';
const cookie = `
  <path d="M71.12 11.40A44 44 0 1 0 93.18 41.53A11 11 0 0 1 80.20 26.00A10 10 0 0 1 71.12 11.40Z" fill="#8CBF6A"/>
  <g fill="${deep}"><circle cx="35" cy="48" r="6.4"/><circle cx="63" cy="48" r="6.4"/><circle cx="45" cy="22" r="3.8"/>
  <circle cx="30" cy="79" r="3.4"/><circle cx="66" cy="82" r="3.8"/><circle cx="20" cy="36" r="3"/></g>
  <path d="M41 60Q49 70 57 60" fill="none" stroke="${deep}" stroke-width="5" stroke-linecap="round"/>
  <g fill="#F0A58C"><circle cx="26" cy="61" r="4.6"/><circle cx="72" cy="61" r="4.6"/></g>`;

const drawing = (size, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${body}</svg>`;
const centered = (scale) => `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${cookie}</g>`;
const shortcut = (name) => {
  const glyph = renderToStaticMarkup(createElement(icons[name], { x: 26, y: 26, width: 48, height: 48, color: deep, strokeWidth: 2 }));
  return `<circle cx="50" cy="50" r="50" fill="#DFEBD3"/>${glyph}`;
};
const save = (name, size, body) =>
  execFileSync('rsvg-convert', ['-w', String(size), '-h', String(size), '-o', `public/icons/${name}.png`], { input: drawing(size, body) });

mkdirSync('public/icons', { recursive: true });
for (const size of [192, 512]) {
  save(`cooky-${size}`, size, `<rect width="100" height="100" rx="22" fill="${deep}"/>${centered(0.82)}`);
  save(`cooky-maskable-${size}`, size, `<rect width="100" height="100" fill="${deep}"/>${centered(0.8)}`);
}
save('shortcut-shopping', 96, shortcut('ShoppingCart'));
save('shortcut-week', 96, shortcut('CalendarDays'));
save('shortcut-recipes', 96, shortcut('ChefHat'));
