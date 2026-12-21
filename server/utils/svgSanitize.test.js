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
