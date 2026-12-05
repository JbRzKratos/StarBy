import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, TrashBin, FloppyDisk, Font, Picture } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { AdminToast, useToast } from '@/components/ui/toast';

interface MagElement {
  id: string;
  type: 'text' | 'image';
  name: string;
  frame: { x: number; y: number; width: number; height: number; zIndex: number };
  content: string;
  textStyle?: {
    fontFamily: string;
    fontSize: number;
    fontWeight: number;
    color: string;
    textAlign: 'left' | 'center' | 'right';
  };
  imageStyle?: { objectFit: 'cover' | 'contain' };
  isEditable?: boolean;
  isReplaceable?: boolean;
}

interface MagPage {
  id: string;
  pageNumber: number;
  layoutType: string;
  title: string;
  backgroundColor: string;
  elements: MagElement[];
}

export function MagazineBuilderPage() {
  const navigate = useNavigate();
  const { toast, show, dismiss } = useToast();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('fashion');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(499);
  const [coverImage, setCoverImage] = useState('');
  const [pages, setPages] = useState<MagPage[]>([
    {
      id: `page-${Date.now()}`,
      pageNumber: 1,
      layoutType: 'cover',
      title: 'Cover Page',
      backgroundColor: '#0D0D0E',
      elements: [],
    },
  ]);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [selectedElId, setSelectedElId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const activePage = pages[activePageIdx];

  async function handleImageUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    isCover: boolean,
    pageIndex?: number,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const data = await adminApi.uploadMagazineAsset(fd);
      if (isCover) {
        setCoverImage(data.url);
      } else if (pageIndex !== undefined) {
        setPages((prev) =>
          prev.map((pg, idx) => {
            if (idx !== pageIndex) return pg;
            const bgIdx = pg.elements.findIndex((el) => el.id.includes('bg'));
            if (bgIdx >= 0) {
              const els = [...pg.elements];
              els[bgIdx] = { ...els[bgIdx], content: data.url };
              return { ...pg, elements: els };
            }
            return {
              ...pg,
              elements: [
                {
                  id: `p${idx}-bg-${Date.now()}`,
                  type: 'image',
                  name: 'Background Image',
                  frame: { x: 0, y: 0, width: 100, height: 100, zIndex: 0 },
                  content: data.url,
                  imageStyle: { objectFit: 'cover' },
                },
                ...pg.elements,
              ],
            };
          }),
        );
      }
      show('Image uploaded cleanly', 'success');
    } catch {
      show('Upload failed', 'error');
    }
  }

  function addPage() {
    const nextPg: MagPage = {
      id: `page-${Date.now()}`,
      pageNumber: pages.length + 1,
      layoutType: pages.length === 0 ? 'cover' : 'blank',
      title: `Page ${pages.length + 1}`,
      backgroundColor: '#0D0D0E',
      elements: [],
    };
    setPages((prev) => [...prev, nextPg]);
    setActivePageIdx(pages.length);
  }

  function addTextBox() {
    if (!activePage) return;
    const newEl: MagElement = {
      id: `text-${Date.now()}`,
      type: 'text',
      name: 'Text Box',
      frame: { x: 10, y: 12, width: 80, height: 12, zIndex: 10 },
      content: 'EDITABLE HEADLINE',
      textStyle: {
        fontFamily: 'Playfair Display, serif',
        fontSize: 32,
        fontWeight: 800,
        color: '#FFFFFF',
        textAlign: 'center',
      },
      isEditable: true,
    };
    setPages((prev) =>
      prev.map((pg, idx) => (idx === activePageIdx ? { ...pg, elements: [...pg.elements, newEl] } : pg)),
    );
    setSelectedElId(newEl.id);
  }

  function addPhotoSlot() {
    if (!activePage) return;
    const newEl: MagElement = {
      id: `slot-${Date.now()}`,
      type: 'image',
      name: 'Photo Placeholder',
      frame: { x: 15, y: 28, width: 70, height: 45, zIndex: 5 },
      content: '',
      imageStyle: { objectFit: 'cover' },
      isReplaceable: true,
    };
    setPages((prev) =>
      prev.map((pg, idx) => (idx === activePageIdx ? { ...pg, elements: [...pg.elements, newEl] } : pg)),
    );
    setSelectedElId(newEl.id);
  }

  function updateElement(elIdx: number, updater: (el: MagElement) => MagElement) {
    setPages((prev) =>
      prev.map((pg, idx) =>
        idx === activePageIdx
          ? { ...pg, elements: pg.elements.map((el, i) => (i === elIdx ? updater(el) : el)) }
          : pg,
      ),
    );
  }

  function removeElement(elIdx: number) {
    setPages((prev) =>
      prev.map((pg, idx) =>
        idx === activePageIdx ? { ...pg, elements: pg.elements.filter((_, i) => i !== elIdx) } : pg,
      ),
    );
  }

  async function handlePublish() {
    if (!name.trim()) {
      show('Enter a template name first', 'error');
      return;
    }
    setIsSaving(true);
    try {
      await adminApi.saveMagazineTemplate({ name: name.trim(), category, description, coverImage, price, pages });
      show('Magazine template published!', 'success');
      setTimeout(() => navigate('/magazines'), 900);
    } catch (err: any) {
      show(err?.message || 'Publish failed', 'error');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Magazine Template Builder</h1>
          <p className="text-xs font-mono text-[#8C8C96] mt-1">
            Compose multi-page editable templates published directly to the Magazine Studio
          </p>
        </div>
        <Button onClick={handlePublish} disabled={isSaving}>
          <FloppyDisk className="w-4 h-4" /> {isSaving ? 'Publishing...' : 'Save & Publish Template'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-3">
            <h2 className="text-xs font-mono font-bold uppercase text-[#8C8C96]">1. Template Details</h2>
            <Input placeholder="Template Name" value={name} onChange={(e) => setName(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 rounded-lg border border-white/15 bg-black/25 px-3 text-sm text-white"
              >
                <option value="fashion">Fashion</option>
                <option value="birthday">Birthday</option>
                <option value="lifestyle">Lifestyle</option>
                <option value="mens">Mens Editorial</option>
              </select>
              <Input
                type="number"
                placeholder="Price ₹"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value) || 499)}
              />
            </div>
            <Textarea
              rows={2}
              placeholder="Template description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="space-y-1">
              <label className="text-xs font-mono text-[#8C8C96] block">Cover Image Upload</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, true)}
                className="text-xs text-slate-300"
              />
            </div>
          </div>

          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-mono font-bold uppercase text-[#8C8C96]">2. Pages ({pages.length})</h2>
              <Button size="sm" variant="outline" onClick={addPage}>
                <Plus className="w-3.5 h-3.5" /> Add Page
              </Button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {pages.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => setActivePageIdx(i)}
                  className={`shrink-0 px-3 py-1.5 rounded-lg font-mono text-xs border cursor-pointer ${
                    activePageIdx === i
                      ? 'bg-[#3B5EFF] border-[#3B5EFF] text-white'
                      : 'bg-black/25 border-white/15 text-slate-300'
                  }`}
                >
                  Pg {i + 1}
                </button>
              ))}
            </div>

            {activePage && (
              <div className="space-y-3 pt-2 border-t border-white/10">
                <div>
                  <label className="text-xs font-mono text-[#8C8C96] block mb-1">
                    Page Background (JPG/PNG)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, false, activePageIdx)}
                    className="text-xs text-slate-300"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" variant="secondary" onClick={addTextBox}>
                    <Font className="w-3.5 h-3.5" /> Add Text Box
                  </Button>
                  <Button size="sm" variant="secondary" onClick={addPhotoSlot}>
                    <Picture className="w-3.5 h-3.5" /> Add Photo Slot
                  </Button>
                </div>

                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {activePage.elements.map((el, idx) => (
                    <div
                      key={el.id}
                      onClick={() => setSelectedElId(el.id)}
                      className={`p-3 rounded-lg bg-black/30 border space-y-2 ${
                        selectedElId === el.id ? 'border-[#3B5EFF]' : 'border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-[#8C8C96] uppercase">{el.name}</span>
                        <button onClick={() => removeElement(idx)} className="text-red-400 cursor-pointer">
                          <TrashBin className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {el.type === 'text' && (
                        <>
                          <Input
                            value={el.content}
                            onChange={(e) =>
                              updateElement(idx, (cur) => ({ ...cur, content: e.target.value }))
                            }
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              type="number"
                              value={el.textStyle?.fontSize || 32}
                              onChange={(e) =>
                                updateElement(idx, (cur) => ({
                                  ...cur,
                                  textStyle: {
                                    ...cur.textStyle!,
                                    fontSize: Number(e.target.value) || 24,
                                  },
                                }))
                              }
                            />
                            <Input
                              type="color"
                              value={el.textStyle?.color || '#FFFFFF'}
                              onChange={(e) =>
                                updateElement(idx, (cur) => ({
                                  ...cur,
                                  textStyle: { ...cur.textStyle!, color: e.target.value },
                                }))
                              }
                            />
                          </div>
                        </>
                      )}
                      <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono">
                        {(['x', 'y', 'width', 'height'] as const).map((coord) => (
                          <Input
                            key={coord}
                            type="number"
                            title={coord.toUpperCase()}
                            value={el.frame[coord]}
                            onChange={(e) =>
                              updateElement(idx, (cur) => ({
                                ...cur,
                                frame: { ...cur.frame, [coord]: Number(e.target.value) || 0 },
                              }))
                            }
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Page Preview */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full max-w-[460px] aspect-[3/4] rounded-xl border border-white/15 bg-[#0D0D0E] relative overflow-hidden shadow-2xl">
            {activePage?.elements.map((el) => {
              const isSelected = el.id === selectedElId;
              return (
                <div
                  key={el.id}
                  onClick={() => setSelectedElId(el.id)}
                  style={{
                    left: `${el.frame.x}%`,
                    top: `${el.frame.y}%`,
                    width: `${el.frame.width}%`,
                    height: `${el.frame.height}%`,
                    zIndex: el.frame.zIndex,
                  }}
                  className={`absolute cursor-pointer ${
                    isSelected ? 'ring-2 ring-[#3B5EFF]' : 'hover:ring-1 hover:ring-white/40'
                  }`}
                >
                  {el.type === 'image' ? (
                    el.content ? (
                      <img src={el.content} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-white/10 border border-dashed border-white/30 flex items-center justify-center text-xs font-mono text-white/60">
                        Photo Slot
                      </div>
                    )
                  ) : (
                    <div
                      style={{
                        fontFamily: el.textStyle?.fontFamily,
                        fontSize: `${Math.max(12, (el.textStyle?.fontSize || 28) * 0.55)}px`,
                        fontWeight: el.textStyle?.fontWeight,
                        color: el.textStyle?.color,
                        textAlign: el.textStyle?.textAlign,
                      }}
                      className="w-full h-full flex items-center justify-center px-2"
                    >
                      {el.content}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
