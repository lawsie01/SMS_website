# SMS tokens from Astryx

Generates `site/src/styles/astryx-tokens.css` with the
[Astryx](https://github.com/meta/astryx) theme engine, seeded from the SMS brand
colours. The site loads none of Astryx itself. No React, no component CSS and
no runtime ship to the browser. Only the resolved values cross over, as CSS
custom properties plus Tailwind utility names.

```sh
cd tools/astryx-theme
npm install
npm run generate
```

Commit the CSS file it writes. The site build does not run this script, and
Netlify never installs these dependencies.

## What comes across

- Semantic colour roles: `text-primary`, `text-secondary`, `bg-surface`,
  `bg-muted`, `bg-inverted`, `border-border`, `border-strong`.
- `border-control`, the edge of a form field. It is 3.8:1 on white. The old
  charcoal-200 edge was 1.7:1, under the 3:1 WCAG asks of a control.
- Status colours for info, success, warning and error, each with a fill
  (`bg-error`), a tint (`bg-error-muted`), text (`text-error`), a border
  (`border-error`) and text for each of those grounds (`text-on-error`,
  `text-on-error-muted`).
- The focus ring values, which `global.css` now reads.

## What does not, and why

- Type scale. Astryx sets 14px body and 10px extra-small for app screens.
  Mapped onto Tailwind it would shrink every page and push labels under the
  site's 11px floor.
- Radii and shadows. The SMS corners and card treatment are their own.
- Spacing. Astryx and Tailwind share the same 4px base already.
- Green text. Astryx derives a readable dark green for accent text. The brand
  never sets green text on a light ground, so the token is left out.

## Brand overrides

Five generated values are replaced with SMS ones in `generate.mjs`: body text
is SMS Dark Grey, the muted ground is SMS Light Grey, text on a green fill is
ink, and the focus ring stays ink with a 2px gap. Each override has a comment
giving the rule behind it.
