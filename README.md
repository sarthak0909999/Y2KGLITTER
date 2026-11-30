# y2k.glitter — demo thrift site

A demo storefront concept for **@y2k.glitter** (Jingkhaw wangsu — India-based Y2K & vintage thrift, worldwide shipping, orders via WhatsApp DM).
Built from the brand's actual Instagram fingerprint: dreamy fairy-adjacent pastels, animal-print one-of-one pieces, "dm to reserve" as the purchase path, and her existing highlight vocabulary (the rail, shopguide, itgirls, luvnotes, wholesale box).

Direction: **Glitter Rail** — a curated one-of-one boutique, not a marketplace grid.

## Run it

No build step. Any static host works:

```bash
# local preview
cd y2k-glitter-site
python -m http.server 8000        # or: npx serve .
# open http://localhost:8000
```

Or just open `index.html` in a browser. Fonts load from Google Fonts (needs internet the first time).

## Deploy

- **Netlify / Vercel / GitHub Pages / Cloudflare Pages**: drag the folder or point the repo at it. No config needed.
- All paths are relative; the site is fully static. `robots.txt` is included.
- To make it a domain site: connect the host, point DNS, done — no environment variables, no backend.

## Files

```
y2k-glitter-site/
├── index.html                 # single-page storefront
├── robots.txt
├── README.md
└── assets/
    ├── css/styles.css         # tokens → base → layout → components
    ├── js/main.js             # reveals, magnetic CTAs, tilt, rail, cursor, form
    └── img/                   # original SVG product art (8 files)
```

## What's real vs. sample (swap before real use)

- **Sample data**: piece names, sizes, prices (₹ + ≈$), condition lines, customer note names, the itgirls captions, and the notify-me list (client-side only — nothing is sent anywhere).
- **Real**: the WhatsApp link (`wa.me/message/B6Q4XIAKO3EHK1`), Instagram handles, bio tagline, highlight names, and the shop's actual purchase flow (reserve via DM, worldwide shipping, India-based).
- Product images are original SVG illustrations in her flat-lay-on-white style — replace with real product photos when available (keep `width`/`height` on `<img>` so layout doesn't shift).

## Interactions (signature bits)

- Sparkle-trail cursor + hero chrome-wordmark sheen — disabled for touch and `prefers-reduced-motion`.
- **The rail**: drag, wheel-vertical→horizontal, keyboard arrows, scroll-snap cards with hover tilt.
- Magnetic CTAs, scroll-reveal with a scroll-past backstop (anchor jumps never leave content stuck).
- Notify-me form with inline validation and live-region status.

## Verified (this build, in-browser)

- Console clean on load; fonts loaded; all images render.
- Rail: drag/wheel/keyboard move it; snap works; focusable.
- Notify form: bad email → error message, good email → success message.
- Mobile drawer: `aria-expanded` toggles, 7 links, closes on link click / Escape (tested with forced mobile CSS).
- Lighthouse: **Accessibility 1.00, Best Practices 1.00, SEO 0.83** (robots flag is the file:// test origin — robots.txt is in the deploy root).
- Contrast: body/faint text ≥ 5:1 on all section backgrounds; gold darkened to pass AA.

## Known limitations

- Single page — no checkout/cart by design: DM is the register, matching how the shop actually sells.
- Notify list is front-end only; wire it to Google Sheets / Formspree / a small API before real use.
- Tested desktop viewport + forced-mobile emulation; resizing a desktop browser also confirms the two breakpoints (1020px, 760px).
- Emoji glyphs in the ticker/footer render per platform font.