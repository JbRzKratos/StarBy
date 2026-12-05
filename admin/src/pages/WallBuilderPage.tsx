import { useState, useEffect } from 'react';
import {
  FloppyDisk,
  Plus,
  TrashBin,
  Copy,
  Layers,
  ArrowsExpand,
  Sliders,
  LayoutCells,
} from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';

interface WallSlot {
  id: string;
  slotType: 'hero' | 'support' | 'accent' | 'hero-panel';
  splitGroupId?: string;
  panelIndex?: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  size: string;
  orientation: 'portrait' | 'landscape' | 'square';
  required: boolean;
  physicalWidthMm: number;
  physicalHeightMm: number;
}

interface WallLayout {
  id: string;
  name: string;
  slug: string;
  description: string;
  wallWidthMm: number;
  wallHeightMm: number;
  coverageLabel: string;
  physicalPrintCount: number;
  logicalArtworkCount: number;
  basePrice: number;
  compareAtPrice?: number | null;
  badge?: string | null;
  recommendedRoom?: string;
  recommendedWallWidth?: string;
  recommendedThemes?: string[];
  version: number;
  published: boolean;
  slots: WallSlot[];
  splitGroups?: any[];
}

export function WallBuilderPage() {
  const [layouts, setLayouts] = useState<WallLayout[]>([]);
  const [activeLayout, setActiveLayout] = useState<WallLayout | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'canvas' | 'meta' | 'split-groups'>('canvas');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(true);

  useEffect(() => {
    adminApi
      .getWallLayouts()
      .then((res) => {
        const list = res.layouts || [];
        setLayouts(list);
        if (list.length > 0) {
          const preferred = list[4] || list[0];
          setActiveLayout(JSON.parse(JSON.stringify(preferred)));
        }
      })
      .catch(() => {});
  }, []);

  if (!activeLayout) {
    return <div className="p-8 font-mono text-sm text-[#8C8C96]">Loading wall layouts...</div>;
  }

  const selectedSlot = activeLayout.slots.find((s) => s.id === selectedSlotId) || null;

  function updateSelectedSlot(field: keyof WallSlot, value: any) {
    if (!selectedSlotId || !activeLayout) return;
    setActiveLayout({
      ...activeLayout,
      slots: activeLayout.slots.map((s) => (s.id === selectedSlotId ? { ...s, [field]: value } : s)),
    });
  }

  function handleAddSlot() {
    if (!activeLayout) return;
    const newSlot: WallSlot = {
      id: `slot-${Date.now()}`,
      slotType: 'support',
      x: 0.4,
      y: 0.35,
      width: 0.16,
      height: 0.32,
      rotation: 0,
      size: 'A4',
      orientation: 'portrait',
      required: false,
      physicalWidthMm: 210,
      physicalHeightMm: 297,
    };
    setActiveLayout({
      ...activeLayout,
      slots: [...activeLayout.slots, newSlot],
      physicalPrintCount: activeLayout.slots.length + 1,
    });
    setSelectedSlotId(newSlot.id);
  }

  function handleAutoGenerateSplitGroup(panelCount: 3 | 5) {
    if (!activeLayout) return;
    const groupId = `split_${Date.now()}`;
    const panelWidth = 0.6 / panelCount;
    const newSlots: WallSlot[] = [];
    for (let i = 0; i < panelCount; i++) {
      const stepOffset = panelCount === 5 ? (i === 2 ? -0.04 : i === 1 || i === 3 ? -0.02 : 0) : 0;
      newSlots.push({
        id: `split-${groupId}-${i}`,
        slotType: 'hero-panel',
        splitGroupId: groupId,
        panelIndex: i,
        size: 'A3',
        orientation: 'portrait',
        x: Number((0.2 + i * (panelWidth + 0.008)).toFixed(3)),
        y: Number((0.25 + stepOffset).toFixed(3)),
        width: Number(panelWidth.toFixed(3)),
        height: 0.5,
        rotation: 0,
        required: true,
        physicalWidthMm: 297,
        physicalHeightMm: 420,
      });
    }
    const newGroup = {
      splitGroupId: groupId,
      id: groupId,
      name: `${panelCount}-Piece Center Hero`,
      panelCount,
      slotIds: newSlots.map((s) => s.id),
    };
    setActiveLayout({
      ...activeLayout,
      slots: [...activeLayout.slots, ...newSlots],
      splitGroups: [...(activeLayout.splitGroups || []), newGroup],
      physicalPrintCount: activeLayout.slots.length + panelCount,
    });
    setSelectedSlotId(newSlots[0].id);
  }

  async function handleSaveLayout() {
    if (!activeLayout) return;
    setIsSaving(true);
    setSaveStatus(null);
    try {
      const splitSet = new Set(activeLayout.slots.filter((s) => s.splitGroupId).map((s) => s.splitGroupId));
      const logicalCount = activeLayout.slots.filter((s) => !s.splitGroupId).length + splitSet.size;
      const res = await adminApi.saveWallLayout({
        ...activeLayout,
        physicalPrintCount: activeLayout.slots.length,
        logicalArtworkCount: logicalCount,
        coverageLabel: `${Math.round(activeLayout.wallWidthMm / 10)} × ${Math.round(activeLayout.wallHeightMm / 10)} cm`,
      });
      if (res.success && res.layout) {
        setActiveLayout(res.layout);
        setLayouts((prev) => {
          const exists = prev.some((l) => l.slug === res.layout.slug);
          return exists
            ? prev.map((l) => (l.slug === res.layout.slug ? res.layout : l))
            : [res.layout, ...prev];
        });
        setSaveStatus(`Saved! Updated to v${res.layout.version}.`);
      }
    } catch (err: any) {
      setSaveStatus(`Error: ${err?.message || 'Could not save'}`);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Wall Layout Builder</h1>
          <p className="text-xs font-mono text-[#8C8C96] mt-1">
            {activeLayout.name} · v{activeLayout.version} · {activeLayout.slots.length} slots
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeLayout.id}
            onChange={(e) => {
              const found = layouts.find((l) => l.id === e.target.value);
              if (found) {
                setActiveLayout(JSON.parse(JSON.stringify(found)));
                setSelectedSlotId(null);
              }
            }}
            className="h-9 rounded-lg border border-white/15 bg-[#1A1A1E] px-3 text-xs font-mono text-white"
          >
            {layouts.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} ({l.slots.length} slots)
              </option>
            ))}
          </select>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const copy: WallLayout = JSON.parse(JSON.stringify(activeLayout));
              copy.id = `layout-${Date.now()}`;
              copy.name = `${copy.name} (Copy)`;
              copy.slug = `${copy.slug}-copy-${Date.now().toString(36)}`;
              copy.version = 1;
              setActiveLayout(copy);
            }}
          >
            <Copy className="w-3.5 h-3.5" /> Duplicate
          </Button>
          <Button size="sm" onClick={handleSaveLayout} disabled={isSaving}>
            <FloppyDisk className="w-3.5 h-3.5" /> {isSaving ? 'Saving...' : 'Save Layout'}
          </Button>
        </div>
      </div>

      {saveStatus && (
        <div className="p-3 bg-[#3B5EFF]/15 border border-[#3B5EFF]/30 rounded-lg text-xs font-mono text-white flex justify-between">
          <span>{saveStatus}</span>
          <button onClick={() => setSaveStatus(null)} className="cursor-pointer">
            ×
          </button>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2">
        {[
          { key: 'canvas', label: `Visual Canvas & Slots (${activeLayout.slots.length})`, Icon: ArrowsExpand },
          { key: 'split-groups', label: `Split Groups (${(activeLayout.splitGroups || []).length})`, Icon: Layers },
          { key: 'meta', label: 'Metadata & Pricing', Icon: Sliders },
        ].map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key as any)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === key ? 'bg-[#3B5EFF] text-white font-semibold' : 'text-[#8C8C96] hover:text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {activeTab === 'canvas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-[#8C8C96]">
              <span>
                Wall: {activeLayout.wallWidthMm} × {activeLayout.wallHeightMm} mm ({activeLayout.coverageLabel})
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowGrid(!showGrid)}
                  className={`inline-flex items-center gap-1 cursor-pointer ${showGrid ? 'text-[#3B5EFF]' : ''}`}
                >
                  <LayoutCells className="w-3.5 h-3.5" /> Grid
                </button>
                <Button size="sm" variant="secondary" onClick={handleAddSlot}>
                  <Plus className="w-3.5 h-3.5" /> Add Slot
                </Button>
              </div>
            </div>

            <div
              className="relative w-full aspect-[16/10] bg-[#16161B] rounded-2xl border-2 border-white/10 overflow-hidden shadow-2xl"
              style={{
                backgroundImage: showGrid
                  ? 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 0)'
                  : undefined,
                backgroundSize: '24px 24px',
              }}
              onClick={() => setSelectedSlotId(null)}
            >
              {activeLayout.slots.map((slot, idx) => {
                const selected = slot.id === selectedSlotId;
                return (
                  <div
                    key={slot.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSlotId(slot.id);
                    }}
                    style={{
                      left: `${slot.x * 100}%`,
                      top: `${slot.y * 100}%`,
                      width: `${slot.width * 100}%`,
                      height: `${slot.height * 100}%`,
                      transform: slot.rotation ? `rotate(${slot.rotation}deg)` : undefined,
                    }}
                    className={`absolute rounded flex flex-col items-center justify-between p-1.5 cursor-pointer border-2 transition-all ${
                      selected
                        ? 'border-[#3B5EFF] bg-[#3B5EFF]/25 z-20'
                        : 'border-white/30 bg-white/10 hover:border-white/60'
                    }`}
                  >
                    <span className="text-[10px] font-mono font-bold text-white">#{idx + 1}</span>
                    <span className="text-[9px] font-mono text-slate-300 uppercase">
                      {slot.size} · {slot.slotType}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-mono font-bold uppercase text-white">Slot Inspector</h3>
            {selectedSlot ? (
              <div className="space-y-3 text-xs font-mono">
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[#8C8C96]">X (0..1)</span>
                    <Input
                      type="number"
                      step={0.01}
                      value={selectedSlot.x}
                      onChange={(e) => updateSelectedSlot('x', Number(e.target.value))}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#8C8C96]">Y (0..1)</span>
                    <Input
                      type="number"
                      step={0.01}
                      value={selectedSlot.y}
                      onChange={(e) => updateSelectedSlot('y', Number(e.target.value))}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#8C8C96]">Width (0..1)</span>
                    <Input
                      type="number"
                      step={0.01}
                      value={selectedSlot.width}
                      onChange={(e) => updateSelectedSlot('width', Number(e.target.value))}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#8C8C96]">Height (0..1)</span>
                    <Input
                      type="number"
                      step={0.01}
                      value={selectedSlot.height}
                      onChange={(e) => updateSelectedSlot('height', Number(e.target.value))}
                    />
                  </label>
                </div>
                <select
                  value={selectedSlot.size}
                  onChange={(e) => updateSelectedSlot('size', e.target.value)}
                  className="w-full h-9 rounded-lg border border-white/15 bg-black/25 px-3 text-white"
                >
                  {['A5', 'A4', 'A3', 'A2', 'A1', '12x16'].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="destructive"
                  className="w-full"
                  onClick={() => {
                    const filtered = activeLayout.slots.filter((s) => s.id !== selectedSlot.id);
                    setActiveLayout({
                      ...activeLayout,
                      slots: filtered,
                      physicalPrintCount: filtered.length,
                    });
                    setSelectedSlotId(null);
                  }}
                >
                  <TrashBin className="w-3.5 h-3.5" /> Delete Slot
                </Button>
              </div>
            ) : (
              <p className="text-xs font-mono text-[#8C8C96]">Click any slot on the wall canvas to inspect or resize.</p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'split-groups' && (
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap gap-3">
            <Button size="sm" onClick={() => handleAutoGenerateSplitGroup(3)}>
              + Generate 3-Piece Split Group
            </Button>
            <Button size="sm" variant="secondary" onClick={() => handleAutoGenerateSplitGroup(5)}>
              + Generate 5-Piece Stepped Split Group
            </Button>
          </div>
          <div className="space-y-2">
            {(activeLayout.splitGroups || []).map((g: any, i: number) => (
              <div key={i} className="p-3 rounded-lg bg-black/25 border border-white/10 text-xs font-mono">
                <p className="text-white font-semibold">{g.name}</p>
                <p className="text-[#8C8C96]">{g.panelCount} panels</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'meta' && (
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
          <div className="space-y-1">
            <label className="text-xs font-mono text-[#8C8C96]">Layout Name</label>
            <Input
              value={activeLayout.name}
              onChange={(e) => setActiveLayout({ ...activeLayout, name: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-mono text-[#8C8C96]">Base Price (₹)</label>
            <Input
              type="number"
              value={activeLayout.basePrice}
              onChange={(e) =>
                setActiveLayout({ ...activeLayout, basePrice: Number(e.target.value) || 0 })
              }
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-mono text-[#8C8C96]">Wall Width (mm)</label>
            <Input
              type="number"
              value={activeLayout.wallWidthMm}
              onChange={(e) =>
                setActiveLayout({ ...activeLayout, wallWidthMm: Number(e.target.value) || 1600 })
              }
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-mono text-[#8C8C96]">Wall Height (mm)</label>
            <Input
              type="number"
              value={activeLayout.wallHeightMm}
              onChange={(e) =>
                setActiveLayout({ ...activeLayout, wallHeightMm: Number(e.target.value) || 1050 })
              }
            />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-mono text-[#8C8C96]">Description</label>
            <Textarea
              rows={3}
              value={activeLayout.description}
              onChange={(e) => setActiveLayout({ ...activeLayout, description: e.target.value })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
