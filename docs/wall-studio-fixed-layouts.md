# Wall Studio update

Updated locally in `D:\Webites\StarBy`. No commit, push or deployment was performed.

## What changed

- Added 24 arrangements from Posterized's publicly delivered layout definitions, including retained legacy layouts, alongside your existing 23 studio layouts: 47 selectable arrangements.
- Preserved fixed placement: artwork changes do not change geometry. Split artwork is assigned atomically across its panels.
- Added an original charcoal room backdrop, a layout rail, a responsive layout library, Room / Focus preview modes and a mobile picker that leaves the wall visible.
- Implemented the requested panel-count and orientation ratio table for both A3 and A4. Stepped 3 accepts 19:11; stepped 5 accepts 44:21. Classic 3/4/5 horizontal accepts 17:8 / 17:6 / 7:2; portrait-sheet vertical stacks accept 4:17 / 3:17 / 1:7. Grids use their specific row/column and sheet-orientation rules.
- Standard A-series portrait and landscape art uses the catalog's existing 5:7 / 7:5 ratio classes (approximations of the ISO paper ratio, 1:√2 / √2:1). 13×19 uses its existing available-size eligibility. Exact physical print dimensions remain recorded in millimetres.
- Unknown split ratios are excluded rather than guessed from orientation. Compatible flat single images can supply a matching grid, such as 5:7 into a portrait 2×2 grid.
- Removed incompatible fallback artwork from theme fill and sanitized older presets/drafts. Four- and five-panel formats remain unfilled when the catalog has no matching ratio. There is currently no catalog artwork tagged 17:6, 7:2, 3:17 or 1:7.
- Corrected the old vertical templates to stack portrait sheets, and isolated undo history when layouts change.
- Fixed six duplicate artwork IDs. Existing saved artwork is resolved against its original image URL when necessary.
- Added a restricted same-origin image route for the R2 images, which did not return CORS headers in the header check. This enables canvas preview export without changing bucket configuration.
- The cart now receives an uploaded image of the complete wall, the per-slot artwork selections, normalized geometry and layout version. Incomplete walls cannot be added.
- The admin layout API includes local templates not yet present in the database, so the new layouts can be priced through the existing admin editor.

## Temporary prices

These prices were assigned with your approval as temporary placeholders. Change the base price and compare-at price in the existing admin wall builder at `/admin/wall-builder`, or edit the relevant entry in `D:\Webites\StarBy\lib\wall-studio\reference-layouts.ts`. A saved database price takes priority through the existing live-price endpoint. Recheck these prices before selling.

| Layout | Stable ID / slug | Physical prints | Artwork choices | Temporary base price |
|---|---|---:|---:|---:|
| Large Wall | wall-large | 17 | 15 | ₹1,399 |
| Track Wall | wall-track | 17 | 7 | ₹1,399 |
| Garage Wall | wall-garage | 23 | 21 | ₹1,799 |
| Classic Wall | wall-classic | 8 | 8 | ₹899 |
| Studio Wall | wall-studio | 10 | 10 | ₹999 |
| Compact Wall | wall-compact | 5 | 5 | ₹699 |
| Full Wall | wall-full | 23 | 21 | ₹1,799 |
| Gallery Wall | wall-gallery | 9 | 9 | ₹899 |
| Centre Wall | wall-centre | 11 | 11 | ₹1,099 |
| Mosaic Wall | wall-mosaic | 19 | 17 | ₹1,499 |
| Mix Wall | wall-mix | 27 | 25 | ₹1,999 |
| Cinema XL Wall | wall-cinema2 | 35 | 33 | ₹2,499 |
| Collector Wall | wall-collector | 44 | 42 | ₹2,999 |
| Hero Wall | wall-hero | 20 | 17 | ₹1,599 |
| Showcase Wall | wall-showcase | 20 | 15 | ₹1,599 |
| Trio XL Wall | wall-trio | 40 | 31 | ₹2,799 |
| Duo Wall | wall-duo | 20 | 18 | ₹1,599 |
| Heart Wall | wall-heart | 15 | 15 | ₹1,299 |
| Panorama Wall | wall-panorama | 17 | 17 | ₹1,399 |
| Cinema Wall | wall-cinema | 17 | 15 | ₹1,399 |
| Grand Wall | wall-grand | 29 | 27 | ₹2,099 |
| Museum Wall | wall-museum | 19 | 17 | ₹1,499 |
| Statement Wall | wall-statement | 38 | 34 | ₹2,699 |
| Mega Wall | wall-mega | 25 | 23 | ₹1,899 |

Counts come from physical panel definitions, not the reference store's inconsistent labels. For example the legacy Mix, Cinema XL and Collector arrangements contain 27, 35 and 44 physical panels in the inspected geometry, respectively. No reference-store artwork, room photos, upload endpoint, product IDs or checkout services were adopted.

## Main implementation files

All paths below are inside `D:\Webites\StarBy`:

- `lib/wall-studio/reference-layouts.ts`: the 24 additional fixed arrangements and temporary prices.
- `lib/wall-studio/layouts-data.ts`: canonical layout registry, including corrected vertical arrangements.
- `lib/wall-studio/ratio-rules.ts`: shared strict compatibility rules and preset/draft sanitization.
- `lib/wall-studio/store.ts`: guarded artwork assignment, draft restore, history and order geometry.
- `lib/wall-studio/scene-geometry.ts`: room coordinate system and responsive placement.
- `components/wall-studio/wall-canvas.tsx`: room and focus previews.
- `components/wall-studio/layout-rail.tsx` and `layout-selector-modal.tsx`: layout selection.
- `components/wall-studio/poster-picker-content.tsx`: compatible artwork selection.
- `lib/wall-studio/capture-preview.ts`: full-wall preview capture and upload.
- `app/api/wall-studio/image/route.ts`: bounded same-origin R2 image delivery.
- `scripts/check-wall-studio.cjs`: offline regression checks.

## Verification

- TypeScript check: `npx tsc --noEmit --incremental false`.
- Offline regression suite: `node scripts/check-wall-studio.cjs` — 2,433 assertions covering the A3/A4 table, stepped formats, fill/shuffle eligibility, unchanged geometry, scene bounds, store assignment guards, picker state and snapshot positions.
- Browser interaction: a normal-poster replacement left all 17 physical slot rectangles unchanged.
- Browser interaction: compatible 19:11 choices shown for the stepped three-panel selection; mobile picker and poster replacement inspected.
- Browser interaction: full-wall preview uploaded successfully through the existing R2 upload endpoint and displayed in the cart. The test cart line was removed afterward. No purchase was made.
- Existing unrelated clothing-mockup and configuration edits were preserved.

## Room asset provenance

Built-in image generation was used. The final project asset is `D:\Webites\StarBy\public\images\wall-studio\charcoal-desk.webp`. Wall Studio uses this dark backdrop for Room view and a fixed charcoal background for Focus view and preview exports.

Final edit prompt: "Edit this existing room backdrop for a dark themed premium wall poster configurator. Keep exactly the same camera framing, dimensions, straight-on frontal wall plane, furniture positions, walnut desk, closed laptop, black lamp and plant. Change the large empty wall to matte warm charcoal dark gray (#25272b approximate), with realistic very subtle plaster texture. Change lighting to an elegant softly lit evening studio: restrained warm light on the desk and a gentle diffuse softbox wash on the wall. The wall should remain visible dark charcoal, not pitch black. Keep the upper 65 percent wall completely blank and evenly toned for overlaying dynamic posters. Preserve all furniture geometry and image aspect ratio. No posters, frames, decorations, logos or text. Refined editorial interior photography; realistic, muted, dark contemporary atmosphere."
