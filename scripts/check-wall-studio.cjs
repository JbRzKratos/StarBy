// Run: node scripts/check-wall-studio.cjs. No network, database, or R2 writes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) {
  return resolve.call(this, name.startsWith('@/') ? path.join(root, name.slice(2)) : name, ...args);
};
require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  module._compile(outputText, filename);
};
const {
  getSlotPosterRule,
  isArtworkCompatibleWithSlot,
  sanitizeSelections,
} = require('../lib/wall-studio/ratio-rules.ts');
const { FREGORO_LAYOUTS } = require('../lib/wall-studio/layouts-data.ts');
const { FREGORO_ARTWORKS } = require('../lib/wall-studio/artworks-data.ts');
const { oneTapThemeFill, shuffleWall } = require('../lib/wall-studio/recommendations.ts');
const {
  getRoomCompositionBox,
  getCompositionBounds,
  ROOM_SCENE,
  fitStage,
} = require('../lib/wall-studio/scene-geometry.ts');

let checks = 0;
function fixture(columns, rows, landscape, size, stepped = false) {
  const [w, h] = size === 'A3' ? [297, 420] : [210, 297];
  const panelWidth = landscape ? h : w,
    panelHeight = landscape ? w : h;
  const slots = Array.from({ length: columns * rows }, (_, i) => ({
    id: `s${i}`,
    x: (i % columns) / columns,
    y: Math.floor(i / columns) / rows,
    width: 1 / columns,
    height: 1 / rows,
    size,
    physicalWidthMm: panelWidth,
    physicalHeightMm: panelHeight,
    orientation: landscape ? 'landscape' : 'portrait',
    slotType: 'hero-panel',
    splitGroupId: 'g',
    panelIndex: i,
  }));
  return {
    id: 'fixture',
    slug: 'fixture',
    slots,
    splitGroups: [
      {
        splitGroupId: 'g',
        name: 'Test',
        panelCount: slots.length,
        slotIds: slots.map((s) => s.id),
        staggered: stepped,
      },
    ],
    wallWidthMm: columns * panelWidth,
    wallHeightMm: rows * panelHeight,
  };
}
for (const size of ['A3', 'A4']) {
  for (const [count, horizontal, vertical] of [
    [3, '17:8', '4:17'],
    [4, '17:6', '3:17'],
    [5, '7:2', '1:7'],
  ]) {
    for (const [c, r, ratio] of [
      [count, 1, horizontal],
      [1, count, vertical],
    ]) {
      const layout = fixture(c, r, false, size);
      assert.deepEqual(getSlotPosterRule(layout.slots[0], layout).primaryRatios, [ratio]);
      checks++;
    }
  }
  for (const [c, r, portraitRatio, landscapeRatio] of [
    [2, 2, '5:7', '7:5'],
    [3, 2, '17:16', '17:8'],
    [3, 3, '5:7', '7:5'],
  ]) {
    for (const landscape of [false, true]) {
      const layout = fixture(c, r, landscape, size);
      assert.deepEqual(getSlotPosterRule(layout.slots[0], layout).primaryRatios, [
        landscape ? landscapeRatio : portraitRatio,
      ]);
      checks++;
    }
  }
}
for (const [panels, ratio] of [
  [3, '19:11'],
  [5, '44:21'],
]) {
  const layout = fixture(panels, 1, false, 'A4', true);
  assert.deepEqual(getSlotPosterRule(layout.slots[0], layout).primaryRatios, [ratio]);
  checks++;
  for (const art of FREGORO_ARTWORKS) {
    assert.equal(
      isArtworkCompatibleWithSlot(art, layout.slots[0], layout),
      art.aspectRatio === ratio && art.isSplitCompatible,
    );
    checks++;
  }
}
for (const layout of FREGORO_LAYOUTS) {
  const geometry = JSON.stringify(layout.slots);
  const filled = oneTapThemeFill(layout, {}, 'all');
  const shuffled = shuffleWall(layout, filled, 'all');
  for (const selections of [filled, shuffled]) {
    for (const slot of layout.slots) {
      const selection = selections[slot.id];
      if (selection) {
        const art = FREGORO_ARTWORKS.find((a) => a.id === selection.artworkId);
        assert.ok(
          art && isArtworkCompatibleWithSlot(art, slot, layout),
          `${layout.id}: incompatible ${slot.id}`,
        );
        checks++;
      }
    }
    assert.deepEqual(sanitizeSelections(layout, selections, FREGORO_ARTWORKS), selections);
    checks++;
  }
  assert.equal(JSON.stringify(layout.slots), geometry);
  checks++;
  const box = getRoomCompositionBox(layout),
    bounds = getCompositionBounds(layout),
    area = ROOM_SCENE.wallArea;
  assert.ok(box.x + bounds.x * box.width >= area.x - 0.0001);
  assert.ok(box.y + bounds.y * box.height >= area.y - 0.0001);
  assert.ok(box.x + (bounds.x + bounds.width) * box.width <= area.x + area.width + 0.0001);
  assert.ok(box.y + (bounds.y + bounds.height) * box.height <= area.y + area.height + 0.0001);
  checks += 4;
}
assert.ok(fitStage(350, 160, 1.5).height <= 160);
checks++;
// Invalid ratios must also be rejected by direct store actions, not only by the picker.
const { useWallStudioStore } = require('../lib/wall-studio/store.ts');
useWallStudioStore.getState().setLayout('hybrid-classic4-cinema-8');
const state = useWallStudioStore.getState();
const split = state.currentLayout.slots.find((slot) => slot.splitGroupId);
const wrongArt = FREGORO_ARTWORKS.find((art) => art.aspectRatio === '17:8');
state.setSplitArtwork(split.splitGroupId, wrongArt);
assert.equal(useWallStudioStore.getState().selections[split.id], undefined);
checks++;
assert.equal(useWallStudioStore.getState().historyIndex, 0);
checks++;
useWallStudioStore.getState().setLayout('compact-01');
const before = JSON.stringify(useWallStudioStore.getState().currentLayout.slots);
const slot = useWallStudioStore.getState().currentLayout.slots[0];
const valid = FREGORO_ARTWORKS.find((art) =>
  isArtworkCompatibleWithSlot(art, slot, useWallStudioStore.getState().currentLayout),
);
useWallStudioStore.getState().openPickerForSlot(slot.id);
useWallStudioStore.getState().setSlotArtwork(slot.id, valid);
assert.equal(useWallStudioStore.getState().isPickerOpen, true);
assert.equal(JSON.stringify(useWallStudioStore.getState().currentLayout.slots), before);
assert.equal(useWallStudioStore.getState().getSnapshot().slots[0].x, slot.x);
checks += 3;
console.log(
  `Passed ${checks} checks: A3/A4 format table, strict eligibility, safe fills, immutable placement, scene bounds, picker state, and order geometry.`,
);
