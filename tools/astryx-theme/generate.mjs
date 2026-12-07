// Builds the SMS design tokens with the Astryx theme engine and writes them to
// site/src/styles/astryx-tokens.css. The site never loads Astryx itself: no
// React, no component CSS, no runtime. Only the resolved token values cross
// over, as plain CSS custom properties plus a Tailwind bridge.
//
// Run from this folder:
//   npm install
//   npm run generate
//
// Change a seed or an override below, rerun, and commit the CSS it writes.
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {defineTheme} from '@astryxdesign/core/theme';
import {themePalette} from '@astryxdesign/core/palette';
import {resolveThemeTokens} from '@astryxdesign/core/theme/tokens';

// The package does not export its package.json, so read it off disk.
const ASTRYX_VERSION = JSON.parse(
  await readFile(new URL('./node_modules/@astryxdesign/core/package.json', import.meta.url), 'utf8'),
).version;
const OUT = fileURLToPath(new URL('../../site/src/styles/astryx-tokens.css', import.meta.url));

// Seeds are the SMS brand values from site/src/styles/global.css. The neutral
// seed is SMS Dark Grey, so every grey Astryx derives stays in the charcoal
// family. The recipe is pinned so an Astryx upgrade cannot move the shades.
const sms = defineTheme({
  name: 'sms',
  palette: themePalette({
    accent: '#38e33a', // SMS Green
    neutral: '#1f1925', // SMS Dark Grey
    recipe: 'astryx-oklch-v2',
  }),
});

// Where Astryx's generated value breaks an SMS brand rule, the brand wins.
// Each line says which rule.
const OVERRIDES = {
  // Body text is SMS Dark Grey, not pure black.
  '--color-text-primary': '#1f1925',
  // Alternating section ground is SMS Light Grey.
  '--color-background-muted': '#f7f7f7',
  // Text on a green fill is ink. Astryx picks a near-black of its own.
  '--color-on-accent': '#1f1925',
  // The focus ring is ink with a 2px gap, as global.css already draws it.
  // Astryx derives a green ring from the accent; green is never a UI colour
  // on white here.
  '--focus-outline-color': '#1f1925',
  '--focus-outline-offset': '2px',
};

// Only the tokens the site has a use for. Astryx's type scale (14px body,
// 10px extra-small), radii and shadows are tuned for app screens and are left
// out on purpose: mapping them onto Tailwind would shrink every page and push
// small labels under the site's 11px floor. Spacing is not listed because
// Astryx and Tailwind share the same 4px base, so there is nothing to bring.
// Green as text (--color-text-accent) is left out because the brand never
// sets green text on a light ground.
const KEEP = [
  '--color-text-primary',
  '--color-text-secondary',
  '--color-text-disabled',
  '--color-background-surface',
  '--color-background-muted',
  '--color-background-inverted',
  '--color-border',
  '--color-border-emphasized',
  '--color-border-control',
  '--color-accent',
  '--color-accent-muted',
  '--color-on-accent',
  ...['info', 'success', 'warning', 'error'].flatMap((s) => [
    `--color-${s}`,
    `--color-${s}-muted`,
    `--color-on-${s}`,
    `--color-on-${s}-muted`,
    `--color-text-${s}`,
    `--color-border-${s}`,
  ]),
  '--focus-outline-width',
  '--focus-outline-style',
  '--focus-outline-color',
  '--focus-outline-offset',
];

const resolved = {...resolveThemeTokens(sms, {mode: 'light'}), ...OVERRIDES};
const missing = KEEP.filter((k) => resolved[k] == null);
if (missing.length) {
  throw new Error(`Astryx ${ASTRYX_VERSION} did not produce: ${missing.join(', ')}`);
}

const rootBlock = KEEP.map((k) => `  ${k}: ${resolved[k]};`).join('\n');

// Tailwind names. These avoid every class the site already uses, so nothing
// existing changes meaning: text-primary, bg-surface, border-control,
// text-error, border-error, bg-error-muted and so on.
const bridge = `
  /* Text */
  --color-primary: var(--color-text-primary);
  --color-secondary: var(--color-text-secondary);
  --color-disabled: var(--color-text-disabled);

  /* Grounds */
  --color-surface: var(--color-background-surface);
  --color-muted: var(--color-background-muted);
  --color-inverted: var(--color-background-inverted);

  /* Lines. border-control is the edge of a form field, at 3:1 or better on
     white so the field can be found without its label. */
  --color-border: var(--color-border);
  --color-border-strong: var(--color-border-emphasized);
  --color-control: var(--color-border-control);

  /* Accent fill. Fill only: the brand never sets green text on white. */
  --color-accent-fill: var(--color-accent);
  --color-accent-muted: var(--color-accent-muted);
  --color-on-accent: var(--color-on-accent);

  /* Status. text-error reads the status text role, border-error the border
     role, bg-error the strong fill. Same pattern for info, success and
     warning. */
${['info', 'success', 'warning', 'error']
  .map(
    (s) => `  --color-${s}: var(--color-${s});
  --color-${s}-muted: var(--color-${s}-muted);
  --color-on-${s}: var(--color-on-${s});
  --color-on-${s}-muted: var(--color-on-${s}-muted);
  --text-color-${s}: var(--color-text-${s});
  --border-color-${s}: var(--color-border-${s});
  --outline-color-${s}: var(--color-border-${s});`,
  )
  .join('\n')}`;

const css = `/* Generated by tools/astryx-theme/generate.mjs with @astryxdesign/core ${ASTRYX_VERSION}.
   Do not edit by hand. Change the seeds or overrides in that script and rerun it.

   Semantic colour roles, status colours and focus ring values, derived by the
   Astryx theme engine from the SMS brand colours. The SMS palette in
   global.css stays the source for brand colour; these sit on top of it. */

:root {
${rootBlock}
}

/* reference: Tailwind generates utilities from these names but does not write
   them back into :root, where they would point at themselves.
   inline: each utility carries the var() directly, so a value changed in the
   :root block above reaches every utility without a rebuild of the bridge. */
@theme reference inline {${bridge}
}
`;

await writeFile(OUT, css);
console.log(`Wrote ${KEEP.length} tokens from Astryx ${ASTRYX_VERSION} to ${OUT}`);
