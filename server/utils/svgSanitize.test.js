const test = require("node:test");
const assert = require("node:assert/strict");
const { sanitizeSvgMarkup } = require("./svgSanitize");

test("preserves the SMIL patterns and SVG filters used by article diagrams", () => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs><filter id="wob"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="5" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="4" /></filter></defs>
      <circle cx="0" cy="0" r="4" opacity="0" filter="url(#wob)">
        <set attributeName="opacity" to="1" begin="0s" />
        <animateMotion dur="2s" begin="0s" repeatCount="indefinite" path="M0,0 Q10,10 20,0" />
      </circle>
      <rect width="10" height="10" opacity="0">
        <animate attributeName="opacity" values="0;0;1;1" keyTimes="0.000;0.050;0.054;1.000" dur="12s" repeatCount="indefinite" />
        <animateTransform attributeName="transform" type="translate" values="0 0;10 0" dur="2s" repeatCount="indefinite" />
      </rect>
    </svg>
  `;
  const sanitized = sanitizeSvgMarkup(svg);
  assert.match(sanitized, /<feTurbulence\b/);
  assert.match(sanitized, /<feDisplacementMap\b/);
  assert.match(sanitized, /<set\b/i);
  assert.match(sanitized, /<animateMotion\b/);
  assert.match(sanitized, /<animate\b/i);
  assert.match(sanitized, /values="0;0;1;1"/);
  assert.match(sanitized, /keyTimes="0\.000;0\.050;0\.054;1\.000"/);
  assert.match(sanitized, /<animateTransform\b/);
});

test("removes SMIL attempts to animate URL-bearing attributes", () => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg">
      <image href="#safe">
        <animate attributeName="href" values="#safe;https://example.com/x.svg" dur="1s" />
      </image>
    </svg>
  `;
  const sanitized = sanitizeSvgMarkup(svg);
  assert.doesNotMatch(sanitized, /<animate\b/i);
  assert.doesNotMatch(sanitized, /https:\/\/example\.com/i);
});


test("preserves safe SVG typography styles and embedded WOFF2 fonts", () => {
  const font = "d09GMgABAAAAKdlfCJc7BpM3BfXE+z3Ph9oUEQrEO0KSZLu811Q4IBXNTj9WFtp0nTbAvRimO4aPsxy4IBTvcv8i4w6fgGc/LGebXOgVPPKQKJYTKRh77BhyivynFfpnvs6p9diMB8AAAA=";
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <style>
        @font-face {
          font-family: "Comic Neue";
          font-weight: 700;
          src: url(data:font/woff2;base64,${font}) format("woff2");
        }
        text { font-family: "Comic Neue", "Comic Sans MS", cursive; font-weight: 700; fill: #111827; }
      </style>
      <text x="5" y="20">Animated text</text>
      <rect width="10" height="10">
        <animate attributeName="width" values="10;20" dur="1s" repeatCount="indefinite" />
      </rect>
    </svg>
  `;
  const sanitized = sanitizeSvgMarkup(svg);
  assert.match(sanitized, /<style>/i);
  assert.match(sanitized, /@font-face/i);
  assert.match(sanitized, /data:font\\/woff2;base64,/i);
  assert.match(sanitized, /font-family: "Comic Neue", "Comic Sans MS", cursive/i);
  assert.match(sanitized, /<animate\\b/i);
});

test("removes unsafe SVG stylesheet rules without retaining executable CSS", () => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg">
      <style>
        @import url(https://attacker.example/evil.css);
        text { fill: red; }
      </style>
      <text>Safe fallback</text>
    </svg>
  `;
  const sanitized = sanitizeSvgMarkup(svg);
  assert.doesNotMatch(sanitized, /<style/i);
  assert.doesNotMatch(sanitized, /attacker\\.example/i);
});
