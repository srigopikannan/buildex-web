import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Layers,
  Plus,
  Trash2,
  Copy,
  ClipboardPaste,
  Undo2,
  Redo2,
  Lock,
  Unlock,
  Monitor,
  Tablet,
  Smartphone,
  Sparkles,
  Grid,
  AlignCenter,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  GripVertical,
  LayoutTemplate
} from 'lucide-react';
import {
  PREBUILT_UX_STRUCTURES,
  UX_COMPONENT_CATEGORIES,
  UX_COMPONENT_LIBRARY,
  generateAiUxSuggestion,
  getDefaultUxArchitecture,
  type UxLibraryItem
} from '../../data/uxComponentLibrary';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import type {
  ColourSystemConfig,
  UIDesignConfig,
  UxArchitectureConfig,
  UxCanvasNode,
  WebsiteCategory,
  WebsitePageItem
} from '../../types/buildex';

interface VisualUxArchitectProps {
  open: boolean;
  onClose: () => void;
  category: WebsiteCategory;
  pages: WebsitePageItem[];
  uiDesign: UIDesignConfig;
  colours: ColourSystemConfig;
  uxArchitecture?: UxArchitectureConfig;
  onChange: (next: UxArchitectureConfig) => void;
}

export const VisualUxArchitect: React.FC<VisualUxArchitectProps> = ({
  open,
  onClose,
  category,
  pages,
  uiDesign,
  colours,
  uxArchitecture,
  onChange
}) => {
  const arch: UxArchitectureConfig = useMemo(
    () => uxArchitecture || getDefaultUxArchitecture(category),
    [uxArchitecture, category]
  );

  const viewport = arch.activeViewport || 'desktop';
  const nodes = arch.canvas[viewport] || [];

  const [leftTab, setLeftTab] = useState<'components' | 'structures' | 'layers' | 'ai'>('components');
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<string[]>(nodes[0] ? [nodes[0].id] : []);
  const [clipboard, setClipboard] = useState<UxCanvasNode[]>([]);
  const [undoStack, setUndoStack] = useState<UxArchitectureConfig[]>([]);
  const [redoStack, setRedoStack] = useState<UxArchitectureConfig[]>([]);
  const [dragLibItem, setDragLibItem] = useState<UxLibraryItem | null>(null);
  const [dragNodeIndex, setDragNodeIndex] = useState<number | null>(null);

  // AI UX generator state with explicit overwrite confirmation
  const [aiPrompt, setAiPrompt] = useState(
    'Create a modern landing page with sticky navigation bar, split hero section, search bar, feature cards grid, and pricing section.'
  );
  const [pendingAiResult, setPendingAiResult] = useState<{ nodes: UxCanvasNode[]; notes: string[]; summary: string } | null>(null);
  const [userEdited, setUserEdited] = useState(false);

  const commitArch = (next: UxArchitectureConfig, trackUndo = true) => {
    if (trackUndo) {
      setUndoStack((prev) => [...prev.slice(-24), arch]);
      setRedoStack([]);
      setUserEdited(true);
    }
    onChange(next);
  };

  const setViewportNodes = (nextNodes: UxCanvasNode[], trackUndo = true) => {
    commitArch(
      {
        ...arch,
        canvas: {
          ...arch.canvas,
          [viewport]: nextNodes
        }
      },
      trackUndo
    );
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, arch]);
    onChange(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, arch]);
    onChange(next);
  };

  const selectedNode = nodes.find((n) => n.id === selectedIds[0]) || null;

  const addLibraryItem = (item: UxLibraryItem, insertIndex?: number) => {
    const newNode: UxCanvasNode = {
      id: `ux_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      componentId: item.id,
      category: item.category,
      variant: item.variant,
      label: item.label,
      props: { ...item.defaultProps }
    };
    const next = [...nodes];
    if (typeof insertIndex === 'number') {
      next.splice(insertIndex, 0, newNode);
    } else {
      next.push(newNode);
    }
    setViewportNodes(next);
    setSelectedIds([newNode.id]);
  };

  const applyPrebuiltStructure = (structId: string) => {
    const found = PREBUILT_UX_STRUCTURES.find((s) => s.id === structId);
    if (!found) return;
    const added: UxCanvasNode[] = found.nodes.map((n, idx) => ({
      ...n,
      id: `ux_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`
    }));
    const next = [...nodes, ...added];
    setViewportNodes(next);
    if (added[0]) setSelectedIds([added[0].id]);
  };

  const moveNode = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= nodes.length) return;
    if (nodes[index]?.locked) return;
    const next = [...nodes];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setViewportNodes(next);
  };

  const duplicateSelected = () => {
    const toDup = nodes.filter((n) => selectedIds.includes(n.id));
    if (toDup.length === 0) return;
    const clones = toDup.map((n, i) => ({
      ...n,
      id: `ux_dup_${Date.now()}_${i}`,
      label: `${n.label} (Copy)`,
      locked: false,
      props: { ...n.props }
    }));
    setViewportNodes([...nodes, ...clones]);
    setSelectedIds(clones.map((c) => c.id));
  };

  const deleteSelected = () => {
    const unlockedIds = new Set(
      nodes.filter((n) => selectedIds.includes(n.id) && !n.locked).map((n) => n.id)
    );
    if (unlockedIds.size === 0) return;
    const next = nodes.filter((n) => !unlockedIds.has(n.id));
    setViewportNodes(next);
    setSelectedIds(next[0] ? [next[0].id] : []);
  };

  const copySelected = () => {
    const picked = nodes.filter((n) => selectedIds.includes(n.id));
    if (picked.length > 0) setClipboard(picked.map((p) => ({ ...p, props: { ...p.props } })));
  };

  const pasteClipboard = () => {
    if (clipboard.length === 0) return;
    const pasted = clipboard.map((n, i) => ({
      ...n,
      id: `ux_paste_${Date.now()}_${i}`,
      locked: false,
      props: { ...n.props }
    }));
    setViewportNodes([...nodes, ...pasted]);
    setSelectedIds(pasted.map((p) => p.id));
  };

  const updateSelectedNode = (patch: Partial<UxCanvasNode>, propPatch?: Partial<UxCanvasNode['props']>) => {
    if (!selectedNode || selectedNode.locked) return;
    const next = nodes.map((n) =>
      n.id === selectedNode.id
        ? {
            ...n,
            ...patch,
            props: propPatch ? { ...n.props, ...propPatch } : n.props
          }
        : n
    );
    setViewportNodes(next);
  };

  // Keyboard shortcuts inside open editor (Undo, Redo, Copy, Paste, Delete)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        copySelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        pasteClipboard();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, nodes, selectedIds, clipboard, undoStack, redoStack]);

  const filteredComponents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return UX_COMPONENT_LIBRARY.filter((c) => {
      const catOk = catFilter === 'All' || c.category === catFilter;
      const qOk =
        !q ||
        c.label.toLowerCase().includes(q) ||
        c.variant.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [searchQuery, catFilter]);

  const handleRunAiUx = () => {
    const res = generateAiUxSuggestion(aiPrompt, category, pages);
    if (userEdited && nodes.length > 0) {
      setPendingAiResult(res);
    } else {
      commitArch({
        ...arch,
        canvas: {
          ...arch.canvas,
          [viewport]: res.nodes
        },
        aiNotes: res.notes
      });
      setSelectedIds(res.nodes[0] ? [res.nodes[0].id] : []);
    }
  };

  const confirmOverwriteAi = () => {
    if (!pendingAiResult) return;
    commitArch({
      ...arch,
      canvas: {
        ...arch.canvas,
        [viewport]: pendingAiResult.nodes
      },
      aiNotes: pendingAiResult.notes
    });
    setSelectedIds(pendingAiResult.nodes[0] ? [pendingAiResult.nodes[0].id] : []);
    setPendingAiResult(null);
  };

  const isButtonNode = selectedNode?.category === 'Buttons';
  const isNavNode = ['Navigation', 'Headers', 'Sidebars', 'Menus', 'Page Navigation'].includes(selectedNode?.category || '');
  const isFormNode = ['Forms', 'Input Fields', 'Search Bars'].includes(selectedNode?.category || '');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Visual UX Architect"
      subtitle={`Three-panel structural UX & interaction editor styled cleanly with your ${uiDesign.style} system (no colour or font overrides).`}
      maxWidth="max-w-[96vw]"
    >
      <div className="space-y-3">
        {/* Top Editor Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED]">
          {/* Responsive Viewport Switcher */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#E8E7ED]">
            {(
              [
                ['desktop', Monitor, 'Desktop'],
                ['tablet', Tablet, 'Tablet'],
                ['mobile', Smartphone, 'Mobile']
              ] as const
            ).map(([vp, Icon, label]) => (
              <button
                key={vp}
                type="button"
                onClick={() => {
                  const nextArch = { ...arch, activeViewport: vp };
                  onChange(nextArch);
                  const vpNodes = nextArch.canvas[vp] || [];
                  setSelectedIds(vpNodes[0] ? [vpNodes[0].id] : []);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                  viewport === vp ? 'bg-[#182238] text-white' : 'text-[#657087] hover:text-[#182238]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Canvas Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="xs"
              variant={arch.snapToGrid ? 'secondary' : 'outline'}
              onClick={() => onChange({ ...arch, snapToGrid: !arch.snapToGrid })}
              leftIcon={<Grid className="w-3.5 h-3.5" />}
            >
              Snap Grid
            </Button>
            <Button
              size="xs"
              variant={arch.showGuides ? 'secondary' : 'outline'}
              onClick={() => onChange({ ...arch, showGuides: !arch.showGuides })}
              leftIcon={<AlignCenter className="w-3.5 h-3.5" />}
            >
              Guides
            </Button>
            <Button size="xs" variant="outline" disabled={undoStack.length === 0} onClick={handleUndo} leftIcon={<Undo2 className="w-3.5 h-3.5" />}>
              Undo
            </Button>
            <Button size="xs" variant="outline" disabled={redoStack.length === 0} onClick={handleRedo} leftIcon={<Redo2 className="w-3.5 h-3.5" />}>
              Redo
            </Button>
            <Button size="xs" variant="outline" disabled={selectedIds.length === 0} onClick={copySelected} title="Copy (Ctrl+C)">
              <Copy className="w-3.5 h-3.5" />
            </Button>
            <Button size="xs" variant="outline" disabled={clipboard.length === 0} onClick={pasteClipboard} title="Paste (Ctrl+V)">
              <ClipboardPaste className="w-3.5 h-3.5" />
            </Button>
            <Button size="xs" variant="outline" disabled={selectedIds.length === 0} onClick={duplicateSelected}>
              Duplicate
            </Button>
            <Button size="xs" variant="danger" disabled={selectedIds.length === 0} onClick={deleteSelected}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* 3-Panel Studio Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[62vh]">
          {/* LEFT PANEL — UX Component Library (24 Categories), Prebuilt Structures, Layers & AI */}
          <div className="lg:col-span-3 rounded-2xl border border-[#E8E7ED] bg-white p-3 flex flex-col gap-2.5 max-h-[66vh] overflow-hidden">
            <div className="grid grid-cols-4 gap-1 bg-[#F8F7F4] p-1 rounded-xl text-[10px] font-bold">
              {(
                [
                  ['components', 'Library'],
                  ['structures', 'Presets'],
                  ['layers', 'Layers'],
                  ['ai', 'AI UX']
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLeftTab(id)}
                  className={`py-1.5 rounded-lg transition ${
                    leftTab === id ? 'bg-[#182238] text-white' : 'text-[#657087]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {leftTab === 'components' && (
              <>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#8A93A6] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    aria-label="Search UX components"
                    placeholder="Search 24 UX categories..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl pl-8 pr-2.5 py-1.5 text-xs"
                  />
                </div>
                <select
                  aria-label="Filter UX category"
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <option value="All">All 24 Categories ({UX_COMPONENT_LIBRARY.length})</option>
                  {UX_COMPONENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>

                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                  {filteredComponents.map((item) => (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDragLibItem(item)}
                      onDragEnd={() => setDragLibItem(null)}
                      className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] hover:border-[#8B7CF6] cursor-grab active:cursor-grabbing flex items-start justify-between gap-2 transition"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase text-[#8B7CF6]">{item.category}</div>
                        <div className="text-xs font-semibold text-[#182238] truncate">{item.variant}</div>
                        <div className="text-[10px] text-[#657087] line-clamp-1">{item.description}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => addLibraryItem(item)}
                        aria-label={`Add ${item.variant}`}
                        className="p-1 rounded-lg bg-white border border-[#E8E7ED] text-[#5B4BC4] hover:bg-[#F1EFFA] shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {leftTab === 'structures' && (
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                <div className="text-[11px] text-[#657087]">Click or add complete multi-section UX flows:</div>
                {PREBUILT_UX_STRUCTURES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => applyPrebuiltStructure(st.id)}
                    className="w-full p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] hover:border-[#8B7CF6] text-left space-y-1 transition"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#182238] flex items-center gap-1.5">
                        <LayoutTemplate className="w-3.5 h-3.5 text-[#8B7CF6]" />
                        {st.name}
                      </span>
                      <Badge tone="neutral">{st.nodes.length}</Badge>
                    </div>
                    <div className="text-[10px] text-[#657087]">{st.description}</div>
                  </button>
                ))}
              </div>
            )}

            {leftTab === 'layers' && (
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                <div className="text-[11px] font-bold text-[#182238] flex items-center gap-1.5 mb-1">
                  <Layers className="w-3.5 h-3.5 text-[#8B7CF6]" />
                  <span>{viewport.toUpperCase()} Layer Hierarchy ({nodes.length})</span>
                </div>
                {nodes.map((node, idx) => {
                  const sel = selectedIds.includes(node.id);
                  return (
                    <div
                      key={node.id}
                      onClick={(e) =>
                        setSelectedIds(
                          e.ctrlKey || e.metaKey
                            ? sel
                              ? selectedIds.filter((id) => id !== node.id)
                              : [...selectedIds, node.id]
                            : [node.id]
                        )
                      }
                      className={`p-2 rounded-xl border text-xs flex items-center justify-between gap-1 cursor-pointer ${
                        sel ? 'bg-[#F1EFFA] border-[#8B7CF6]' : 'bg-[#F8F7F4] border-[#E8E7ED]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#182238] truncate">
                          {idx + 1}. {node.label}
                        </div>
                        <div className="text-[10px] text-[#657087]">{node.category}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewportNodes(
                              nodes.map((n) => (n.id === node.id ? { ...n, locked: !n.locked } : n))
                            );
                          }}
                          title={node.locked ? 'Unlock' : 'Lock'}
                          className="p-1 text-[#657087] hover:text-[#182238]"
                        >
                          {node.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewportNodes(
                              nodes.map((n) =>
                                n.id === node.id ? { ...n, props: { ...n.props, visible: n.props.visible === false } } : n
                              )
                            );
                          }}
                          title="Toggle visibility"
                          className="p-1 text-[#657087] hover:text-[#182238]"
                        >
                          {node.props.visible === false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {leftTab === 'ai' && (
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                <div className="text-xs font-bold text-[#182238] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#8B7CF6]" />
                  <span>AI-Assisted UX Architecture</span>
                </div>
                <textarea
                  rows={4}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="w-full rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] p-2.5 text-xs"
                  placeholder="Describe your desired page structure, navigation, search, and user flow..."
                />
                <Button size="sm" className="w-full" onClick={handleRunAiUx} leftIcon={<Sparkles className="w-3.5 h-3.5" />}>
                  Generate Editable UX Layout
                </Button>

                {pendingAiResult && (
                  <div className="p-2.5 rounded-xl bg-[#FDF6E9] border border-[#F6DFB5] space-y-2 text-[11px] text-[#8E5B13]">
                    <div className="font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Replace manual canvas edits?</span>
                    </div>
                    <p>You have manual UX edits on {viewport}. Confirm to apply the AI suggestion.</p>
                    <div className="flex gap-1.5">
                      <Button size="xs" variant="primary" onClick={confirmOverwriteAi}>Confirm Replace</Button>
                      <Button size="xs" variant="outline" onClick={() => setPendingAiResult(null)}>Cancel</Button>
                    </div>
                  </div>
                )}

                {Array.isArray(arch.aiNotes) && arch.aiNotes.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#E8E7ED]">
                    <div className="text-[10px] font-bold uppercase text-[#5B4BC4]">UX Recommendations</div>
                    {arch.aiNotes.map((note, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-[#F1EFFA]/60 text-[11px] text-[#182238] flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#269B73] shrink-0 mt-0.5" />
                        <span>{note}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CENTRE PANEL — Interactive Drag-and-Drop Visual UX Canvas */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragLibItem) {
                addLibraryItem(dragLibItem);
                setDragLibItem(null);
              }
            }}
            className="lg:col-span-6 rounded-2xl border border-[#E8E7ED] p-4 flex flex-col gap-3 max-h-[66vh] overflow-y-auto relative"
            style={{
              backgroundColor: colours.background,
              backgroundImage: arch.snapToGrid
                ? `radial-gradient(${colours.primary}22 1px, transparent 1px)`
                : undefined,
              backgroundSize: arch.snapToGrid ? '16px 16px' : undefined
            }}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold bg-white/90 px-3 py-1.5 rounded-xl border border-[#E8E7ED]">
              <span className="text-[#182238]">
                Canvas ({viewport}) · {nodes.length} Components · Style: {uiDesign.style}
              </span>
              <span className="text-[#657087]">Drag from Library or Reorder Blocks</span>
            </div>

            <div
              className="mx-auto w-full flex flex-wrap gap-2.5 transition-all"
              style={{
                maxWidth: viewport === 'mobile' ? 375 : viewport === 'tablet' ? 680 : '100%'
              }}
            >
              {nodes.length === 0 ? (
                <div className="w-full py-16 text-center rounded-2xl border-2 border-dashed border-[#D6D3E3] bg-white/80 text-xs text-[#657087]">
                  Drag components from the Left Panel or apply a Prebuilt UX Structure.
                </div>
              ) : (
                nodes.map((node, idx) => {
                  const isSelected = selectedIds.includes(node.id);
                  const wClass =
                    node.props.width === '1/2'
                      ? 'w-[calc(50%-0.35rem)]'
                      : node.props.width === '1/3'
                      ? 'w-[calc(33.33%-0.45rem)]'
                      : node.props.width === '2/3'
                      ? 'w-[calc(66.66%-0.35rem)]'
                      : node.props.width === 'auto'
                      ? 'w-auto min-w-[160px]'
                      : 'w-full';

                  return (
                    <div
                      key={node.id}
                      draggable={!node.locked}
                      onDragStart={() => setDragNodeIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (dragLibItem) {
                          addLibraryItem(dragLibItem, idx);
                          setDragLibItem(null);
                        } else if (dragNodeIndex !== null && dragNodeIndex !== idx && !nodes[dragNodeIndex]?.locked) {
                          const next = [...nodes];
                          const [moved] = next.splice(dragNodeIndex, 1);
                          next.splice(idx, 0, moved);
                          setViewportNodes(next);
                          setDragNodeIndex(null);
                        }
                      }}
                      onClick={(e) =>
                        setSelectedIds(
                          e.ctrlKey || e.metaKey
                            ? isSelected
                              ? selectedIds.filter((id) => id !== node.id)
                              : [...selectedIds, node.id]
                            : [node.id]
                        )
                      }
                      className={`${wClass} rounded-xl p-3 border transition cursor-pointer relative ${
                        node.props.visible === false ? 'opacity-45' : ''
                      } ${isSelected ? 'ring-2 ring-[#8B7CF6]' : ''}`}
                      style={{
                        backgroundColor: colours.cardBg,
                        borderColor: isSelected ? colours.primary : colours.border,
                        borderStyle: arch.showGuides && isSelected ? 'solid' : undefined,
                        textAlign: node.props.alignment || 'left'
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <GripVertical className="w-3.5 h-3.5 text-[#8A93A6] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: colours.accent }}>
                              {node.category} · {node.variant}
                            </div>
                            <div className="text-xs font-bold truncate" style={{ color: colours.headingText }}>
                              {node.label}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {node.locked && <Lock className="w-3 h-3 text-[#B78A68]" />}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveNode(idx, -1);
                            }}
                            disabled={idx === 0 || Boolean(node.locked)}
                            className="p-1 rounded bg-[#F8F7F4] border border-[#E8E7ED] disabled:opacity-35"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveNode(idx, 1);
                            }}
                            disabled={idx === nodes.length - 1 || Boolean(node.locked)}
                            className="p-1 rounded bg-[#F8F7F4] border border-[#E8E7ED] disabled:opacity-35"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 mt-2 text-[10px]" style={{ color: colours.bodyText }}>
                        <span className="px-2 py-0.5 rounded bg-[#F8F7F4] border border-[#E8E7ED]">
                          Width: {node.props.width || 'full'}
                        </span>
                        {node.props.columns && (
                          <span className="px-2 py-0.5 rounded bg-[#F8F7F4] border border-[#E8E7ED]">
                            {node.props.columns} cols
                          </span>
                        )}
                        {node.props.clickAction && (
                          <span className="px-2 py-0.5 rounded bg-[#F1EFFA] text-[#5B4BC4]">
                            Action: {node.props.clickAction}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT PANEL — UX Property Inspector (Structure & Behavior ONLY) */}
          <div className="lg:col-span-3 rounded-2xl border border-[#E8E7ED] bg-white p-3.5 space-y-3 max-h-[66vh] overflow-y-auto">
            <div className="border-b border-[#E8E7ED] pb-2">
              <div className="text-xs font-bold text-[#182238]">UX Property Inspector</div>
              <div className="text-[10px] text-[#657087]">Structure, routing &amp; interactions only</div>
            </div>

            {!selectedNode ? (
              <p className="text-xs text-[#657087]">Select a component on the canvas to configure its UX properties.</p>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-[#182238] mb-1">Component Label</label>
                  <input
                    type="text"
                    disabled={Boolean(selectedNode.locked)}
                    value={selectedNode.label}
                    onChange={(e) => updateSelectedNode({ label: e.target.value })}
                    className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2.5 py-1.5 text-xs"
                  />
                </div>

                {/* General Section / Container / Layout Properties */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#182238] mb-1">Width</label>
                    <select
                      disabled={Boolean(selectedNode.locked)}
                      value={selectedNode.props.width || 'full'}
                      onChange={(e) => updateSelectedNode({}, { width: e.target.value as any })}
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                    >
                      <option value="full">Full (100%)</option>
                      <option value="2/3">2/3 Width</option>
                      <option value="1/2">1/2 Width</option>
                      <option value="1/3">1/3 Width</option>
                      <option value="auto">Auto</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#182238] mb-1">Height</label>
                    <select
                      disabled={Boolean(selectedNode.locked)}
                      value={selectedNode.props.height || 'standard'}
                      onChange={(e) => updateSelectedNode({}, { height: e.target.value as any })}
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                    >
                      <option value="compact">Compact</option>
                      <option value="standard">Standard</option>
                      <option value="tall">Tall</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#182238] mb-1">Columns</label>
                    <select
                      disabled={Boolean(selectedNode.locked)}
                      value={selectedNode.props.columns || 1}
                      onChange={(e) => updateSelectedNode({}, { columns: Number(e.target.value) as any })}
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                    >
                      <option value={1}>1 Column</option>
                      <option value={2}>2 Columns</option>
                      <option value={3}>3 Columns</option>
                      <option value={4}>4 Columns</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#182238] mb-1">Alignment</label>
                    <select
                      disabled={Boolean(selectedNode.locked)}
                      value={selectedNode.props.alignment || 'left'}
                      onChange={(e) => updateSelectedNode({}, { alignment: e.target.value as any })}
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#182238] mb-1">Padding</label>
                    <select
                      disabled={Boolean(selectedNode.locked)}
                      value={selectedNode.props.padding || 'balanced'}
                      onChange={(e) => updateSelectedNode({}, { padding: e.target.value as any })}
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                    >
                      <option value="compact">Compact</option>
                      <option value="balanced">Balanced</option>
                      <option value="spacious">Spacious</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#182238] mb-1">Margin</label>
                    <select
                      disabled={Boolean(selectedNode.locked)}
                      value={selectedNode.props.margin || 'md'}
                      onChange={(e) => updateSelectedNode({}, { margin: e.target.value as any })}
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                    >
                      <option value="none">None</option>
                      <option value="sm">Small</option>
                      <option value="md">Medium</option>
                      <option value="lg">Large</option>
                    </select>
                  </div>
                </div>

                {/* Button Specific UX */}
                {(isButtonNode || selectedNode.props.clickAction) && (
                  <div className="space-y-2 pt-2 border-t border-[#E8E7ED]">
                    <div className="text-[10px] font-bold uppercase text-[#5B4BC4]">Action &amp; State</div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#182238] mb-1">Click Action</label>
                      <select
                        disabled={Boolean(selectedNode.locked)}
                        value={selectedNode.props.clickAction || 'navigate'}
                        onChange={(e) => updateSelectedNode({}, { clickAction: e.target.value as any })}
                        className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                      >
                        <option value="navigate">Navigate to Page</option>
                        <option value="open-modal">Open Modal / Drawer</option>
                        <option value="scroll">Smooth Scroll to Section</option>
                        <option value="filter">Filter Content</option>
                        <option value="submit">Submit Form</option>
                        <option value="toggle">Toggle State</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#182238] mb-1">Destination Route</label>
                      <select
                        disabled={Boolean(selectedNode.locked)}
                        value={selectedNode.props.destination || '/'}
                        onChange={(e) => updateSelectedNode({}, { destination: e.target.value })}
                        className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                      >
                        <option value="/">Homepage (/)</option>
                        {pages.filter((p) => p.enabled).map((pg) => (
                          <option key={pg.slug} value={pg.slug}>{pg.name} ({pg.slug})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Navigation Specific UX */}
                {isNavNode && (
                  <div className="space-y-2 pt-2 border-t border-[#E8E7ED]">
                    <div className="text-[10px] font-bold uppercase text-[#5B4BC4]">Navigation Behavior</div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#182238] mb-1">Navigation Type</label>
                      <select
                        disabled={Boolean(selectedNode.locked)}
                        value={selectedNode.props.navigationType || 'horizontal'}
                        onChange={(e) => updateSelectedNode({}, { navigationType: e.target.value as any })}
                        className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                      >
                        <option value="horizontal">Horizontal Bar</option>
                        <option value="centered">Centered Links</option>
                        <option value="sidebar">Collapsible Sidebar</option>
                        <option value="drawer">Slide-Out Drawer</option>
                        <option value="tabs">Tab Strip</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#182238] mb-1">Dropdown Behavior</label>
                      <select
                        disabled={Boolean(selectedNode.locked)}
                        value={selectedNode.props.dropdownBehavior || 'click'}
                        onChange={(e) => updateSelectedNode({}, { dropdownBehavior: e.target.value as any })}
                        className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                      >
                        <option value="click">Open on Click</option>
                        <option value="hover">Open on Hover</option>
                        <option value="mega-menu">Expand Mega Menu</option>
                        <option value="none">No Dropdowns</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Form / Search Specific UX */}
                {isFormNode && (
                  <div className="space-y-2 pt-2 border-t border-[#E8E7ED]">
                    <div className="text-[10px] font-bold uppercase text-[#5B4BC4]">Form &amp; Validation UX</div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#182238] mb-1">Validation Mode</label>
                      <select
                        disabled={Boolean(selectedNode.locked)}
                        value={selectedNode.props.validationBehavior || 'live'}
                        onChange={(e) => updateSelectedNode({}, { validationBehavior: e.target.value as any })}
                        className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                      >
                        <option value="live">Live Field Validation</option>
                        <option value="inline-strict">Strict Inline + Required Checks</option>
                        <option value="on-submit">Validate on Submit</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#182238] mb-1">Submit Action</label>
                      <select
                        disabled={Boolean(selectedNode.locked)}
                        value={selectedNode.props.submitAction || 'toast'}
                        onChange={(e) => updateSelectedNode({}, { submitAction: e.target.value as any })}
                        className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                      >
                        <option value="toast">Show Success Feedback Toast</option>
                        <option value="api-post">Submit to Backend API</option>
                        <option value="redirect">Redirect on Success</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Responsive & Visibility */}
                <div className="space-y-2 pt-2 border-t border-[#E8E7ED]">
                  <label className="block text-[11px] font-semibold text-[#182238]">Responsive Behavior</label>
                  <select
                    disabled={Boolean(selectedNode.locked)}
                    value={selectedNode.props.responsiveBehavior || 'stack-mobile'}
                    onChange={(e) => updateSelectedNode({}, { responsiveBehavior: e.target.value as any })}
                    className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5 text-xs"
                  >
                    <option value="stack-mobile">Stack Vertically on Mobile</option>
                    <option value="collapse-drawer">Collapse into Drawer</option>
                    <option value="scroll-x">Horizontal Scroll Container</option>
                    <option value="hide-mobile">Hide on Small Screens</option>
                  </select>

                  <label className="flex items-center justify-between pt-1 cursor-pointer">
                    <span className="text-[11px] font-semibold text-[#182238]">Visible in {viewport}</span>
                    <input
                      type="checkbox"
                      checked={selectedNode.props.visible !== false}
                      onChange={(e) => updateSelectedNode({}, { visible: e.target.checked })}
                      className="accent-[#8B7CF6]"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="primary" onClick={onClose}>
            Apply UX Architecture &amp; Preview Live
          </Button>
        </div>
      </div>
    </Modal>
  );
};
