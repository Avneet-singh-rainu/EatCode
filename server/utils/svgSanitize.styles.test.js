const test = require("node:test");
const assert = require("node:assert/strict");
const { sanitizeSvgMarkup } = require("./svgSanitize");

const FONT = "d09GMgABAAAAKdlfCJc7BpM3BfXE+z3Ph9oUEQrEO0KSZLu811Q4IBXNTj9WFtp0nTbAvRimO4aPsxy4IBTvcv8i4w6fgGc/LGebXOgVPPKQKJYTKRh77BhyivynFfpnvs6p9diMB8AAAA=";

test("preserves the supplied animated SVG features and embedded Comic Neue font", () => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360" width="800" height="360">
      <style>
        @font-face {
          font-family: "Comic Neue";
          font-weight: 700;
          src: url(data:font/woff2;base64,${FONT}) format("woff2");
        }
        text { font-family: "Comic Neue", "Comic Sans MS", cursive; font-weight: 700; fill: #111827; }
      </style>
      <defs>
        <filter id="wob" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="5" result="n"/>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="4"/>
        </filter>
      </defs>
      <path d="M180,150 L325,150 M475,150 L620,150" fill="none" stroke-dasharray="9 7">
        <animate attributeName="stroke-dashoffset" from="32" to="0" dur="1.2s" repeatCount="indefinite"/>
      </path>
      <circle r="10" fill="#FDE047" opacity="0">
        <set attributeName="opacity" to="1" begin="0s"/>
        <animateMotion dur="4s" repeatCount="indefinite" path="M180,150 L325,150 L475,150 L620,150"/>
      </circle>
      <rect x="30" y="250" height="26" width="0">
        <animate attributeName="width" values="0;740;740;0" keyTimes="0;0.5;0.9;1" dur="6s" repeatCount="indefinite"/>
      </rect>
      <g opacity="0">
        <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.33;0.34;0.95;1" dur="6s" repeatCount="indefinite"/>
      </g>
    </svg>
  `;

  const sanitized = sanitizeSvgMarkup(svg);
  assert.match(sanitized, /<style/i);
  assert.match(sanitized, /@font-face/i);
  assert.ok(sanitized.includes("data:font/woff2;base64,"));
  assert.match(sanitized, /Comic Neue/);
  assert.ok(sanitized.includes("<animate"));
  assert.ok(sanitized.includes("<animateMotion"));
  assert.ok(sanitized.includes("<set"));
  assert.match(sanitized, /stroke-dashoffset/);
  assert.match(sanitized, /keyTimes=/);
  assert.match(sanitized, /feTurbulence/);
});

test("drops stylesheets containing CSS escape sequences", () => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg">
      <style>@im\\70ort url(https://attacker.example/evil.css); text { fill: red; }</style>
      <text>Safe fallback</text>
    </svg>
  `;

  const sanitized = sanitizeSvgMarkup(svg);
  assert.doesNotMatch(sanitized, /<style/i);
  assert.ok(!sanitized.includes("attacker.example"));
});

test("does not preserve remote font sources", () => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg">
      <style>
        @font-face { font-family: "Remote"; font-weight: 700; src: url(https://attacker.example/font.woff2); }
        text { font-family: "Remote"; }
      </style>
      <text>Fallback text</text>
    </svg>
  `;

  const sanitized = sanitizeSvgMarkup(svg);
  assert.doesNotMatch(sanitized, /<style/i);
  assert.ok(!sanitized.includes("attacker.example"));
});
