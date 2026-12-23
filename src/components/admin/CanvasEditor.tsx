import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  ArrowDownToLine,
  ArrowUpToLine,
  Check,
  Film,
  Grid,
  ImagePlus,
  Layers,
  Pencil,
  Redo2,
  Trash2,
  Type,
  Undo2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { uploadProjectAsset } from "@/lib/storage";
import { parseVideoEmbed } from "@/lib/videoEmbed";
import {
  computeCanvasHeight,
  emptyLocalizedText,
  estimateCanvasItemHeight,
  type CanvasConfig,
  type CanvasItem,
} from "@/types/project";
import { CanvasItemView } from "@/components/portfolio/CanvasRenderer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Corner = "nw" | "ne" | "sw" | "se";
type ToolMode = "select" | "place-text";

type MoveEntry = {
  id: string;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
};

type SnapGuide =
  | { orientation: "vertical"; pos: number; start: number; end: number }
  | { orientation: "horizontal"; pos: number; start: number; end: number }
  | {
      orientation: "spacing-x";
      y: number;
      start: number;
      end: number;
      gap: number;
    };

type DragState =
  | {
      mode: "move";
      startClientX: number;
      startClientY: number;
      entries: MoveEntry[];
      minX: number;
      maxRight: number;
      minY: number;
      maxBottom: number;
    }
  | {
      mode: "resize";
      itemId: string;
      corner: Corner;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
      aspectRatio: number;
    }
  | {
      mode: "group-resize";
      corner: Corner;
      startClientX: number;
      startClientY: number;
      entries: Array<MoveEntry & { origExplicitH?: number }>;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
      aspectRatio: number;
    }
  | {
      mode: "marquee";
      startX: number; // % of board width
      startY: number; // width-relative % units
      currentX: number;
      currentY: number;
      additive: boolean;
      baseSelected: string[];
      moved: boolean;
    };

type MarqueeRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type CanvasEditorProps = {
  slug: string;
  canvas: CanvasConfig;
  pageFrameless?: boolean;
  onChange: (next: CanvasConfig) => void;
  onTrackDeletedAsset?: (storagePath?: string) => void;
};

const SQUARE_GRID_PRESETS = [16, 24, 32] as const;

const ITEM_TYPE_LABELS: Record<CanvasItem["type"], string> = {
  image: "Imagem",
  video: "Vídeo",
  text: "Texto",
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function makeItemId(): string {
  return `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const CanvasEditor = ({
  slug,
  canvas,
  pageFrameless,
  onChange,
  onTrackDeletedAsset,
}: CanvasEditorProps) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [boardWidth, setBoardWidth] = useState(900);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [toolMode, setToolMode] = useState<ToolMode>("select");
  const [gridEnabled, setGridEnabled] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [inspectorLang, setInspectorLang] = useState<"pt-BR" | "en">("pt-BR");
  const [marqueeRect, setMarqueeRect] = useState<MarqueeRect | null>(null);
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [historyCounts, setHistoryCounts] = useState({ past: 0, future: 0 });

  const pastRef = useRef<CanvasConfig[]>([]);
  const futureRef = useRef<CanvasConfig[]>([]);
  const dragStartCanvasRef = useRef<CanvasConfig | null>(null);
  const dragMutatedRef = useRef(false);
  const dragRef = useRef<DragState | null>(null);
  const suppressNextBoardClickRef = useRef(false);
  const canvasRef = useRef(canvas);
  canvasRef.current = canvas;
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;

  const gridColumns = canvas.gridColumns >= 16 ? canvas.gridColumns : 24;
  const squareStepPct = 100 / gridColumns;

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setBoardWidth(el.clientWidth);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const selectedItems = canvas.items.filter((item) =>
    selectedIds.includes(item.id),
  );
  const selectedItem = selectedItems.length === 1 ? selectedItems[0] : null;
  const isMultiSelected = selectedItems.length > 1;

  const syncHistoryCounts = useCallback(() => {
    setHistoryCounts({
      past: pastRef.current.length,
      future: futureRef.current.length,
    });
  }, []);

  const pushHistory = useCallback(
    (snapshot: CanvasConfig) => {
      pastRef.current = [...pastRef.current.slice(-49), snapshot];
      futureRef.current = [];
      syncHistoryCounts();
    },
    [syncHistoryCounts],
  );

  const commitCanvas = useCallback(
    (next: CanvasConfig, recordHistory = true) => {
      if (recordHistory) {
        pushHistory(canvasRef.current);
      }
      onChange(next);
    },
    [onChange, pushHistory],
  );

  const handleUndo = useCallback(() => {
    if (pastRef.current.length === 0) return;
    const prev = pastRef.current[pastRef.current.length - 1];
    pastRef.current = pastRef.current.slice(0, -1);
    futureRef.current = [...futureRef.current.slice(-49), canvasRef.current];
    syncHistoryCounts();
    setEditingTextId(null);
    onChange(prev);
  }, [onChange, syncHistoryCounts]);

  const handleRedo = useCallback(() => {
    if (futureRef.current.length === 0) return;
    const next = futureRef.current[futureRef.current.length - 1];
    futureRef.current = futureRef.current.slice(0, -1);
    pastRef.current = [...pastRef.current.slice(-49), canvasRef.current];
    syncHistoryCounts();
    setEditingTextId(null);
    onChange(next);
  }, [onChange, syncHistoryCounts]);

  const updateItems = useCallback(
    (updater: (item: CanvasItem) => CanvasItem, recordHistory = true) => {
      const current = canvasRef.current;
      const nextItems = current.items.map(updater);
      const nextCanvas: CanvasConfig = {
        ...current,
        items: nextItems,
      };
      nextCanvas.height = Math.max(
        current.height,
        computeCanvasHeight(nextCanvas, 8),
      );
      commitCanvas(nextCanvas, recordHistory);
    },
    [commitCanvas],
  );

  const updateItem = useCallback(
    (id: string, patch: Partial<CanvasItem>, recordHistory = true) => {
      updateItems(
        (item) => (item.id === id ? { ...item, ...patch } : item),
        recordHistory,
      );
    },
    [updateItems],
  );

  const deleteItems = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const current = canvasRef.current;
      for (const item of current.items) {
        if (idSet.has(item.id)) {
          onTrackDeletedAsset?.(item.storagePath);
          onTrackDeletedAsset?.(item.posterStoragePath);
        }
      }
      commitCanvas({
        ...current,
        items: current.items.filter((i) => !idSet.has(i.id)),
      });
      setSelectedIds((prev) => prev.filter((id) => !idSet.has(id)));
      setEditingTextId((prev) => (prev && idSet.has(prev) ? null : prev));
    },
    [commitCanvas, onTrackDeletedAsset],
  );

  // Atalhos de teclado: Esc, Ctrl/Cmd+A, setas para mover grupo, Delete/Backspace
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (toolMode === "place-text") {
          setToolMode("select");
          return;
        }
        if (editingTextId) {
          setEditingTextId(null);
          return;
        }
        if (selectedIdsRef.current.length > 0) {
          setSelectedIds([]);
          return;
        }
      }

      if (editingTextId) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        setSelectedIds(canvasRef.current.items.map((i) => i.id));
        return;
      }

      const activeIds = selectedIdsRef.current;
      if (activeIds.length === 0) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteItems(activeIds);
        return;
      }

      const current = canvasRef.current;
      const activeSet = new Set(activeIds);
      const group = current.items.filter((i) => activeSet.has(i.id));
      if (group.length === 0) return;

      const cols = current.gridColumns >= 16 ? current.gridColumns : 24;
      const step = gridEnabled ? 100 / cols : 0.5;
      const mult = e.shiftKey ? 2 : 1;
      const delta = step * mult;

      let dx = 0;
      let dy = 0;
      if (e.key === "ArrowLeft") dx = -delta;
      else if (e.key === "ArrowRight") dx = delta;
      else if (e.key === "ArrowUp") dy = -delta;
      else if (e.key === "ArrowDown") dy = delta;
      else return;

      e.preventDefault();
      const minX = Math.min(...group.map((i) => i.x));
      const maxRight = Math.max(...group.map((i) => i.x + i.w));
      const minY = Math.min(...group.map((i) => i.y));
      const clampedDx = clamp(dx, -minX, 100 - maxRight);
      const clampedDy = Math.max(-minY, dy);

      updateItems((item) =>
        activeSet.has(item.id)
          ? {
              ...item,
              x: round2(item.x + clampedDx),
              y: round2(Math.max(0, item.y + clampedDy)),
            }
          : item,
      );
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    editingTextId,
    toolMode,
    gridEnabled,
    updateItems,
    deleteItems,
    handleUndo,
    handleRedo,
  ]);

  const snapValue = (val: number, step: number, active: boolean) => {
    if (!active || step <= 0) return round2(val);
    return round2(Math.round(val / step) * step);
  };

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || boardWidth <= 0) return;

      const current = canvasRef.current;

      if (drag.mode === "marquee") {
        const rect = boardRef.current?.getBoundingClientRect();
        if (!rect || rect.width <= 0) return;
        const curX = clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100);
        const curY = Math.max(0, ((e.clientY - rect.top) / rect.width) * 100);
        drag.currentX = curX;
        drag.currentY = curY;
        if (
          Math.abs(curX - drag.startX) > 0.5 ||
          Math.abs(curY - drag.startY) > 0.5
        ) {
          drag.moved = true;
        }

        const left = Math.min(drag.startX, curX);
        const top = Math.min(drag.startY, curY);
        const width = Math.abs(curX - drag.startX);
        const height = Math.abs(curY - drag.startY);
        setMarqueeRect({ left, top, width, height });

        const hitIds = current.items
          .filter((item) => {
            const itemH = estimateCanvasItemHeight(item);
            const overlapsX = item.x < left + width && item.x + item.w > left;
            const overlapsY = item.y < top + height && item.y + itemH > top;
            return overlapsX && overlapsY;
          })
          .map((item) => item.id);

        const nextSelected = drag.additive
          ? Array.from(new Set([...drag.baseSelected, ...hitIds]))
          : hitIds;
        setSelectedIds(nextSelected);
        return;
      }

      const disableAllSnap = e.altKey;
      const activeGridSnap = !disableAllSnap && gridEnabled;
      const cols = current.gridColumns >= 16 ? current.gridColumns : 24;
      const step = 100 / cols;

      const dxPct = ((e.clientX - drag.startClientX) / boardWidth) * 100;
      const dyPct = ((e.clientY - drag.startClientY) / boardWidth) * 100;

      if (drag.mode === "move") {
        const groupW = drag.maxRight - drag.minX;
        const groupH = drag.maxBottom - drag.minY;
        const rawMinX = clamp(drag.minX + dxPct, 0, 100 - groupW);
        const rawMinY = Math.max(0, drag.minY + dyPct);

        let targetMinX = rawMinX;
        let targetMinY = rawMinY;
        const guides: SnapGuide[] = [];

        if (!disableAllSnap) {
          const movingSet = new Set(drag.entries.map((ent) => ent.id));
          const others = current.items.filter((i) => !movingSet.has(i.id));
          const SNAP_THRESHOLD = 0.9; // ~9px on a 1000px canvas

          // Vertical (X) magnetic alignment to sibling edges/centers + canvas center
          const xAnchors = [
            { val: rawMinX, offset: 0 },
            { val: rawMinX + groupW / 2, offset: groupW / 2 },
            { val: rawMinX + groupW, offset: groupW },
          ];
          const xTargets: { pos: number; top: number; bottom: number }[] = [
            { pos: 50, top: 0, bottom: computeCanvasHeight(current, 4) },
          ];
          for (const other of others) {
            const oh = estimateCanvasItemHeight(other);
            xTargets.push(
              { pos: other.x, top: other.y, bottom: other.y + oh },
              { pos: other.x + other.w / 2, top: other.y, bottom: other.y + oh },
              { pos: other.x + other.w, top: other.y, bottom: other.y + oh },
            );
          }

          let bestXDist = SNAP_THRESHOLD + 0.001;
          let bestXSnap: {
            minX: number;
            guides: SnapGuide[];
          } | null = null;

          for (const anchor of xAnchors) {
            for (const t of xTargets) {
              const dist = Math.abs(anchor.val - t.pos);
              if (dist < bestXDist) {
                const candidateMinX = t.pos - anchor.offset;
                if (
                  candidateMinX >= -0.01 &&
                  candidateMinX <= 100 - groupW + 0.01
                ) {
                  bestXDist = dist;
                  bestXSnap = {
                    minX: clamp(candidateMinX, 0, 100 - groupW),
                    guides: [
                      {
                        orientation: "vertical",
                        pos: round2(t.pos),
                        start: round2(Math.min(rawMinY, t.top)),
                        end: round2(Math.max(rawMinY + groupH, t.bottom)),
                      },
                    ],
                  };
                }
              }
            }
          }

          // Equal horizontal spacing snap for items in the same row
          const rowSiblings = others
            .filter((o) => {
              const oh = estimateCanvasItemHeight(o);
              const overlapY =
                Math.min(rawMinY + groupH, o.y + oh) - Math.max(rawMinY, o.y);
              return overlapY > Math.min(groupH, oh) * 0.25;
            })
            .sort((a, b) => a.x - b.x);

          const guideMidY = round2(rawMinY + groupH / 2);

          // Case 1: Match gap of two siblings to the left (A, B, [dragged])
          for (let i = 0; i + 1 < rowSiblings.length; i++) {
            const a = rowSiblings[i];
            const b = rowSiblings[i + 1];
            const gap = b.x - (a.x + a.w);
            if (gap < 0.2 || gap > 30) continue;

            // Place to the right of B with the same gap
            const candRight = b.x + b.w + gap;
            if (candRight >= 0 && candRight <= 100 - groupW) {
              const dist = Math.abs(rawMinX - candRight);
              if (dist < bestXDist) {
                bestXDist = dist;
                bestXSnap = {
                  minX: candRight,
                  guides: [
                    {
                      orientation: "spacing-x",
                      y: guideMidY,
                      start: round2(a.x + a.w),
                      end: round2(b.x),
                      gap: round2(gap),
                    },
                    {
                      orientation: "spacing-x",
                      y: guideMidY,
                      start: round2(b.x + b.w),
                      end: round2(candRight),
                      gap: round2(gap),
                    },
                  ],
                };
              }
            }

            // Place to the left of A with the same gap
            const candLeft = a.x - gap - groupW;
            if (candLeft >= 0 && candLeft <= 100 - groupW) {
              const dist = Math.abs(rawMinX - candLeft);
              if (dist < bestXDist) {
                bestXDist = dist;
                bestXSnap = {
                  minX: candLeft,
                  guides: [
                    {
                      orientation: "spacing-x",
                      y: guideMidY,
                      start: round2(candLeft + groupW),
                      end: round2(a.x),
                      gap: round2(gap),
                    },
                    {
                      orientation: "spacing-x",
                      y: guideMidY,
                      start: round2(a.x + a.w),
                      end: round2(b.x),
                      gap: round2(gap),
                    },
                  ],
                };
              }
            }
          }

          // Case 2: Center evenly between two flanking siblings (A, [dragged], B)
          for (let i = 0; i + 1 < rowSiblings.length; i++) {
            const a = rowSiblings[i];
            const b = rowSiblings[i + 1];
            const avail = b.x - (a.x + a.w);
            const eqGap = (avail - groupW) / 2;
            if (eqGap < 0.2) continue;
            const candMid = a.x + a.w + eqGap;
            if (candMid >= 0 && candMid <= 100 - groupW) {
              const dist = Math.abs(rawMinX - candMid);
              if (dist < bestXDist) {
                bestXDist = dist;
                bestXSnap = {
                  minX: candMid,
                  guides: [
                    {
                      orientation: "spacing-x",
                      y: guideMidY,
                      start: round2(a.x + a.w),
                      end: round2(candMid),
                      gap: round2(eqGap),
                    },
                    {
                      orientation: "spacing-x",
                      y: guideMidY,
                      start: round2(candMid + groupW),
                      end: round2(b.x),
                      gap: round2(eqGap),
                    },
                  ],
                };
              }
            }
          }

          if (bestXSnap) {
            targetMinX = round2(bestXSnap.minX);
            guides.push(...bestXSnap.guides);
          } else if (activeGridSnap) {
            targetMinX = clamp(
              snapValue(rawMinX, step, true),
              0,
              round2(100 - groupW),
            );
          }

          // Horizontal (Y) magnetic alignment to sibling edges/centers
          const yAnchors = [
            { val: rawMinY, offset: 0 },
            { val: rawMinY + groupH / 2, offset: groupH / 2 },
            { val: rawMinY + groupH, offset: groupH },
          ];
          const yTargets: { pos: number; left: number; right: number }[] = [];
          for (const other of others) {
            const oh = estimateCanvasItemHeight(other);
            yTargets.push(
              { pos: other.y, left: other.x, right: other.x + other.w },
              { pos: other.y + oh / 2, left: other.x, right: other.x + other.w },
              { pos: other.y + oh, left: other.x, right: other.x + other.w },
            );
          }

          let bestYDist = SNAP_THRESHOLD + 0.001;
          let bestYSnap: { minY: number; pos: number; start: number; end: number } | null = null;
          for (const anchor of yAnchors) {
            for (const t of yTargets) {
              const dist = Math.abs(anchor.val - t.pos);
              if (dist < bestYDist) {
                const candidateMinY = t.pos - anchor.offset;
                if (candidateMinY >= -0.01) {
                  bestYDist = dist;
                  bestYSnap = {
                    minY: Math.max(0, candidateMinY),
                    pos: t.pos,
                    start: Math.min(targetMinX, t.left),
                    end: Math.max(targetMinX + groupW, t.right),
                  };
                }
              }
            }
          }

          if (bestYSnap) {
            targetMinY = round2(bestYSnap.minY);
            guides.push({
              orientation: "horizontal",
              pos: round2(bestYSnap.pos),
              start: round2(bestYSnap.start),
              end: round2(bestYSnap.end),
            });
          } else if (activeGridSnap) {
            targetMinY = Math.max(0, snapValue(rawMinY, step, true));
          }
        }

        setSnapGuides(guides);

        const appliedDx = targetMinX - drag.minX;
        const appliedDy = targetMinY - drag.minY;

        const entryMap = new Map(drag.entries.map((ent) => [ent.id, ent]));
        dragMutatedRef.current = true;
        updateItems((item) => {
          const ent = entryMap.get(item.id);
          if (!ent) return item;
          return {
            ...item,
            x: round2(clamp(ent.origX + appliedDx, 0, 100 - ent.origW)),
            y: round2(Math.max(0, ent.origY + appliedDy)),
          };
        }, false);
      } else if (drag.mode === "resize") {
        const isLeft = drag.corner === "nw" || drag.corner === "sw";
        const isTop = drag.corner === "nw" || drag.corner === "ne";

        const rawW = isLeft ? drag.origW - dxPct : drag.origW + dxPct;
        const minW = Math.max(8, activeGridSnap ? step * 2 : 8);
        const maxW = isLeft ? drag.origX + drag.origW : 100 - drag.origX;
        let nextW = clamp(rawW, minW, maxW);
        const resizeGuides: SnapGuide[] = [];

        if (!disableAllSnap) {
          const others = current.items.filter((i) => i.id !== drag.itemId);
          const SNAP_THRESHOLD = 0.9;
          const anchorRight = drag.origX + drag.origW;
          const anchorBottom = drag.origY + drag.origH;
          const rawX = isLeft ? anchorRight - nextW : drag.origX;
          const rawH = nextW / drag.aspectRatio;
          const rawY = isTop ? anchorBottom - rawH : drag.origY;
          const movingEdgeX = isLeft ? rawX : rawX + nextW;
          const movingEdgeY = isTop ? rawY : rawY + rawH;

          let bestDist = SNAP_THRESHOLD + 0.001;
          let bestResult: { w: number; guide: SnapGuide } | null = null;

          // Snap moving horizontal edge (left or right) to sibling edges/centers + canvas center/edges
          const xTargets: { pos: number; top: number; bottom: number }[] = [
            { pos: 0, top: rawY, bottom: rawY + rawH },
            { pos: 50, top: 0, bottom: computeCanvasHeight(current, 4) },
            { pos: 100, top: rawY, bottom: rawY + rawH },
          ];
          for (const o of others) {
            const oh = estimateCanvasItemHeight(o);
            xTargets.push(
              { pos: o.x, top: o.y, bottom: o.y + oh },
              { pos: o.x + o.w / 2, top: o.y, bottom: o.y + oh },
              { pos: o.x + o.w, top: o.y, bottom: o.y + oh },
            );
          }

          for (const t of xTargets) {
            const dist = Math.abs(movingEdgeX - t.pos);
            if (dist < bestDist) {
              const candW = isLeft ? anchorRight - t.pos : t.pos - drag.origX;
              if (candW >= minW && candW <= maxW) {
                const candH = candW / drag.aspectRatio;
                const candY = isTop ? anchorBottom - candH : drag.origY;
                if (candY >= -0.01) {
                  bestDist = dist;
                  bestResult = {
                    w: candW,
                    guide: {
                      orientation: "vertical",
                      pos: round2(t.pos),
                      start: round2(Math.min(candY, t.top)),
                      end: round2(Math.max(candY + candH, t.bottom)),
                    },
                  };
                }
              }
            }
          }

          // Snap moving vertical edge (top or bottom) to sibling edges/centers (preserving aspect ratio)
          for (const o of others) {
            const oh = estimateCanvasItemHeight(o);
            const yEdges = [o.y, o.y + oh / 2, o.y + oh];
            for (const targetY of yEdges) {
              const dist = Math.abs(movingEdgeY - targetY);
              if (dist < bestDist) {
                const candH = isTop ? anchorBottom - targetY : targetY - drag.origY;
                const candW = candH * drag.aspectRatio;
                if (candW >= minW && candW <= maxW && targetY >= 0) {
                  const candX = isLeft ? anchorRight - candW : drag.origX;
                  bestDist = dist;
                  bestResult = {
                    w: candW,
                    guide: {
                      orientation: "horizontal",
                      pos: round2(targetY),
                      start: round2(Math.min(candX, o.x)),
                      end: round2(Math.max(candX + candW, o.x + o.w)),
                    },
                  };
                }
              }
            }
          }

          if (bestResult) {
            nextW = round2(bestResult.w);
            resizeGuides.push(bestResult.guide);
          } else if (activeGridSnap) {
            nextW = clamp(snapValue(nextW, step, true), minW, maxW);
          } else {
            nextW = round2(nextW);
          }
        } else {
          nextW = round2(nextW);
        }

        setSnapGuides(resizeGuides);

        const nextX = isLeft
          ? round2(clamp(drag.origX + (drag.origW - nextW), 0, 100 - nextW))
          : drag.origX;

        const nextH = nextW / drag.aspectRatio;
        const nextY = isTop
          ? round2(Math.max(0, drag.origY + (drag.origH - nextH)))
          : drag.origY;

        dragMutatedRef.current = true;
        updateItem(drag.itemId, { x: nextX, y: nextY, w: nextW }, false);
      } else if (drag.mode === "group-resize") {
        const isLeft = drag.corner === "nw" || drag.corner === "sw";
        const isTop = drag.corner === "nw" || drag.corner === "ne";

        const anchorX = isLeft ? drag.origX + drag.origW : drag.origX;
        const anchorY = isTop ? drag.origY + drag.origH : drag.origY;

        const minItemOrigW = Math.min(...drag.entries.map((ent) => ent.origW));
        const minScale = Math.min(1, 4 / Math.max(minItemOrigW, 0.1));
        const minW = Math.max(8, drag.origW * minScale);
        const maxWByX = isLeft ? anchorX : 100 - anchorX;
        const maxWByTop = isTop ? anchorY * drag.aspectRatio : 100;
        const maxW = Math.max(minW, Math.min(100, maxWByX, maxWByTop));

        const rawW = isLeft ? drag.origW - dxPct : drag.origW + dxPct;
        let nextW = clamp(rawW, minW, maxW);
        const resizeGuides: SnapGuide[] = [];

        if (!disableAllSnap) {
          const movingSet = new Set(drag.entries.map((ent) => ent.id));
          const others = current.items.filter((i) => !movingSet.has(i.id));
          const SNAP_THRESHOLD = 0.9;
          const rawX = isLeft ? anchorX - nextW : anchorX;
          const rawH = nextW / drag.aspectRatio;
          const rawY = isTop ? anchorY - rawH : anchorY;
          const movingEdgeX = isLeft ? rawX : rawX + nextW;
          const movingEdgeY = isTop ? rawY : rawY + rawH;

          let bestDist = SNAP_THRESHOLD + 0.001;
          let bestResult: { w: number; guide: SnapGuide } | null = null;

          const xTargets: { pos: number; top: number; bottom: number }[] = [
            { pos: 0, top: rawY, bottom: rawY + rawH },
            { pos: 50, top: 0, bottom: computeCanvasHeight(current, 4) },
            { pos: 100, top: rawY, bottom: rawY + rawH },
          ];
          for (const o of others) {
            const oh = estimateCanvasItemHeight(o);
            xTargets.push(
              { pos: o.x, top: o.y, bottom: o.y + oh },
              { pos: o.x + o.w / 2, top: o.y, bottom: o.y + oh },
              { pos: o.x + o.w, top: o.y, bottom: o.y + oh },
            );
          }

          for (const t of xTargets) {
            const dist = Math.abs(movingEdgeX - t.pos);
            if (dist < bestDist) {
              const candW = isLeft ? anchorX - t.pos : t.pos - anchorX;
              if (candW >= minW && candW <= maxW) {
                const candH = candW / drag.aspectRatio;
                const candY = isTop ? anchorY - candH : anchorY;
                if (candY >= -0.01) {
                  bestDist = dist;
                  bestResult = {
                    w: candW,
                    guide: {
                      orientation: "vertical",
                      pos: round2(t.pos),
                      start: round2(Math.min(candY, t.top)),
                      end: round2(Math.max(candY + candH, t.bottom)),
                    },
                  };
                }
              }
            }
          }

          for (const o of others) {
            const oh = estimateCanvasItemHeight(o);
            const yEdges = [o.y, o.y + oh / 2, o.y + oh];
            for (const targetY of yEdges) {
              const dist = Math.abs(movingEdgeY - targetY);
              if (dist < bestDist) {
                const candH = isTop ? anchorY - targetY : targetY - anchorY;
                const candW = candH * drag.aspectRatio;
                if (candW >= minW && candW <= maxW && targetY >= 0) {
                  const candX = isLeft ? anchorX - candW : anchorX;
                  bestDist = dist;
                  bestResult = {
                    w: candW,
                    guide: {
                      orientation: "horizontal",
                      pos: round2(targetY),
                      start: round2(Math.min(candX, o.x)),
                      end: round2(Math.max(candX + candW, o.x + o.w)),
                    },
                  };
                }
              }
            }
          }

          if (bestResult) {
            nextW = round2(bestResult.w);
            resizeGuides.push(bestResult.guide);
          } else if (activeGridSnap) {
            nextW = clamp(snapValue(nextW, step, true), minW, maxW);
          } else {
            nextW = round2(nextW);
          }
        } else {
          nextW = round2(nextW);
        }

        setSnapGuides(resizeGuides);

        const scale = nextW / drag.origW;
        const entryMap = new Map(drag.entries.map((ent) => [ent.id, ent]));
        dragMutatedRef.current = true;
        updateItems((item) => {
          const ent = entryMap.get(item.id);
          if (!ent) return item;
          const scaledW = round2(clamp(ent.origW * scale, 4, 100));
          const scaledX = round2(
            clamp(anchorX + (ent.origX - anchorX) * scale, 0, 100 - scaledW),
          );
          const scaledY = round2(
            Math.max(0, anchorY + (ent.origY - anchorY) * scale),
          );
          return {
            ...item,
            x: scaledX,
            y: scaledY,
            w: scaledW,
            ...(ent.origExplicitH !== undefined
              ? { h: round2(Math.max(2, ent.origExplicitH * scale)) }
              : {}),
          };
        }, false);
      }
    },
    [boardWidth, gridEnabled, updateItem, updateItems],
  );

  const handlePointerUp = useCallback(() => {
    const drag = dragRef.current;
    if (drag?.mode === "marquee" && drag.moved) {
      suppressNextBoardClickRef.current = true;
    }
    if (
      (drag?.mode === "move" ||
        drag?.mode === "resize" ||
        drag?.mode === "group-resize") &&
      dragMutatedRef.current &&
      dragStartCanvasRef.current
    ) {
      pushHistory(dragStartCanvasRef.current);
    }
    dragStartCanvasRef.current = null;
    dragMutatedRef.current = false;
    dragRef.current = null;
    setMarqueeRect(null);
    setSnapGuides([]);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
  }, [handlePointerMove, pushHistory]);

  const startMarquee = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (toolMode === "place-text" || e.button !== 0) return;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;

    const startX = clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100);
    const startY = Math.max(0, ((e.clientY - rect.top) / rect.width) * 100);
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;

    setEditingTextId(null);
    dragRef.current = {
      mode: "marquee",
      startX,
      startY,
      currentX: startX,
      currentY: startY,
      additive,
      baseSelected: selectedIdsRef.current,
      moved: false,
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  const startMove = (
    e: ReactPointerEvent<HTMLDivElement>,
    item: CanvasItem,
  ) => {
    if (toolMode === "place-text") return;
    if (editingTextId === item.id) return;
    e.stopPropagation();

    const isToggle = e.shiftKey || e.ctrlKey || e.metaKey;
    const currentSelected = selectedIdsRef.current;
    let nextSelected: string[];

    if (isToggle) {
      if (currentSelected.includes(item.id)) {
        nextSelected = currentSelected.filter((id) => id !== item.id);
        setSelectedIds(nextSelected);
        return;
      }
      nextSelected = [...currentSelected, item.id];
      setSelectedIds(nextSelected);
    } else if (currentSelected.includes(item.id)) {
      nextSelected = currentSelected;
    } else {
      nextSelected = [item.id];
      setSelectedIds(nextSelected);
    }

    if (editingTextId && editingTextId !== item.id) {
      setEditingTextId(null);
    }

    const nextSet = new Set(nextSelected);
    const entries: MoveEntry[] = canvasRef.current.items
      .filter((i) => nextSet.has(i.id))
      .map((i) => ({
        id: i.id,
        origX: i.x,
        origY: i.y,
        origW: i.w,
        origH: estimateCanvasItemHeight(i),
      }));

    if (entries.length === 0) return;

    dragStartCanvasRef.current = canvasRef.current;
    dragMutatedRef.current = false;
    dragRef.current = {
      mode: "move",
      startClientX: e.clientX,
      startClientY: e.clientY,
      entries,
      minX: Math.min(...entries.map((ent) => ent.origX)),
      maxRight: Math.max(...entries.map((ent) => ent.origX + ent.origW)),
      minY: Math.min(...entries.map((ent) => ent.origY)),
      maxBottom: Math.max(...entries.map((ent) => ent.origY + ent.origH)),
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  const startResize = (
    e: ReactPointerEvent<HTMLButtonElement>,
    item: CanvasItem,
    corner: Corner,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    setSelectedIds([item.id]);
    const estH = estimateCanvasItemHeight(item);
    const ratio =
      item.naturalAspectRatio && item.naturalAspectRatio > 0
        ? item.naturalAspectRatio
        : item.w / Math.max(estH, 1);
    dragStartCanvasRef.current = canvasRef.current;
    dragMutatedRef.current = false;
    dragRef.current = {
      mode: "resize",
      itemId: item.id,
      corner,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: item.x,
      origY: item.y,
      origW: item.w,
      origH: estH,
      aspectRatio: ratio,
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  const startGroupResize = (
    e: ReactPointerEvent<HTMLButtonElement>,
    corner: Corner,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const activeSet = new Set(selectedIdsRef.current);
    const entries = canvasRef.current.items
      .filter((i) => activeSet.has(i.id))
      .map((i) => ({
        id: i.id,
        origX: i.x,
        origY: i.y,
        origW: i.w,
        origH: estimateCanvasItemHeight(i),
        origExplicitH: i.h,
      }));
    if (entries.length < 2) return;

    const minX = Math.min(...entries.map((ent) => ent.origX));
    const minY = Math.min(...entries.map((ent) => ent.origY));
    const maxRight = Math.max(...entries.map((ent) => ent.origX + ent.origW));
    const maxBottom = Math.max(...entries.map((ent) => ent.origY + ent.origH));
    const origW = Math.max(1, maxRight - minX);
    const origH = Math.max(1, maxBottom - minY);

    dragStartCanvasRef.current = canvasRef.current;
    dragMutatedRef.current = false;
    dragRef.current = {
      mode: "group-resize",
      corner,
      startClientX: e.clientX,
      startClientY: e.clientY,
      entries,
      origX: minX,
      origY: minY,
      origW,
      origH,
      aspectRatio: origW / origH,
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  const handleBoardClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressNextBoardClickRef.current) {
      suppressNextBoardClickRef.current = false;
      return;
    }

    if (toolMode !== "place-text") {
      if (!e.shiftKey && !e.ctrlKey && !e.metaKey) {
        setSelectedIds([]);
      }
      setEditingTextId(null);
      return;
    }

    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;

    const clickXPct = ((e.clientX - rect.left) / rect.width) * 100;
    const clickYPct = ((e.clientY - rect.top) / rect.width) * 100;
    const defaultW = round2(snapValue(37.5, squareStepPct, gridEnabled));
    const x = clamp(
      snapValue(clickXPct, squareStepPct, gridEnabled),
      0,
      round2(100 - defaultW),
    );
    const y = Math.max(0, snapValue(clickYPct, squareStepPct, gridEnabled));

    const current = canvasRef.current;
    const maxZ = current.items.reduce((m, i) => Math.max(m, i.zIndex), 0);
    const newItem: CanvasItem = {
      id: makeItemId(),
      type: "text",
      x,
      y,
      w: defaultW,
      zIndex: maxZ + 1,
      heading: emptyLocalizedText(),
      body: emptyLocalizedText(),
      align: "left",
    };

    const nextCanvas: CanvasConfig = {
      ...current,
      items: [...current.items, newItem],
    };
    nextCanvas.height = computeCanvasHeight(nextCanvas, 8);
    commitCanvas(nextCanvas);
    setToolMode("select");
    setSelectedIds([newItem.id]);
    setEditingTextId(newItem.id);
  };

  const handleUploadFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (fileArray.length === 0) {
      toast.error("Selecione arquivos de imagem (PNG, JPG, WebP ou GIF)");
      return;
    }

    setIsUploading(true);
    try {
      const current = canvasRef.current;
      const maxZ = current.items.reduce((m, i) => Math.max(m, i.zIndex), 0);
      const startY =
        current.items.length === 0 ? 0 : computeCanvasHeight(current, 3);
      const newItems: CanvasItem[] = [];
      let cursorY = startY;

      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        const uploaded = await uploadProjectAsset(slug, file);
        const ratio = uploaded.aspectRatio ?? 1.45;
        const defaultW = 50;
        const itemH = defaultW / ratio;
        newItems.push({
          id: makeItemId(),
          type: "image",
          x: i % 2 === 0 ? 0 : 50,
          y: round2(cursorY),
          w: round2(defaultW - 1),
          naturalAspectRatio: round2(ratio),
          zIndex: maxZ + i + 1,
          src: uploaded.url,
          storagePath: uploaded.storagePath,
          caption: emptyLocalizedText(),
        });
        if (i % 2 === 1 || i === fileArray.length - 1) {
          cursorY += itemH + 3;
        }
      }

      const nextCanvas: CanvasConfig = {
        ...current,
        items: [...current.items, ...newItems],
      };
      nextCanvas.height = computeCanvasHeight(nextCanvas, 8);
      commitCanvas(nextCanvas);
      if (newItems.length > 0) {
        setSelectedIds(newItems.map((n) => n.id));
      }
      toast.success(
        `${newItems.length} ${newItems.length === 1 ? "imagem enviada" : "imagens enviadas"} (otimizadas em WebP)`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Falha ao enviar imagens",
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddVideo = () => {
    setToolMode("select");
    const current = canvasRef.current;
    const maxZ = current.items.reduce((m, i) => Math.max(m, i.zIndex), 0);
    const y = current.items.length === 0 ? 0 : computeCanvasHeight(current, 3);
    const newItem: CanvasItem = {
      id: makeItemId(),
      type: "video",
      x: 16.67,
      y: round2(y),
      w: 66.67,
      naturalAspectRatio: 16 / 9,
      zIndex: maxZ + 1,
      href: "",
      poster: "",
      caption: { "pt-BR": "Ver vídeo", en: "Watch video" },
    };
    const nextCanvas: CanvasConfig = {
      ...current,
      items: [...current.items, newItem],
    };
    nextCanvas.height = computeCanvasHeight(nextCanvas, 8);
    commitCanvas(nextCanvas);
    setSelectedIds([newItem.id]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleUploadFiles(e.dataTransfer.files);
    }
  };

  const changeLayerForSelection = (direction: "front" | "back") => {
    if (selectedIds.length === 0) return;
    const activeSet = new Set(selectedIds);
    const zValues = canvas.items.map((i) => i.zIndex);
    const maxZ = Math.max(...zValues, 1);
    const minZ = Math.min(...zValues, 1);

    let offset = 1;
    updateItems((item) => {
      if (!activeSet.has(item.id)) return item;
      if (direction === "front") {
        return { ...item, zIndex: maxZ + offset++ };
      }
      return { ...item, zIndex: Math.max(0, minZ - 1) };
    });
  };

  const alignSelection = (
    mode: "left" | "centerX" | "right" | "top" | "centerY" | "bottom",
  ) => {
    if (selectedItems.length < 2) return;
    const activeSet = new Set(selectedIds);
    const minX = Math.min(...selectedItems.map((i) => i.x));
    const maxRight = Math.max(...selectedItems.map((i) => i.x + i.w));
    const centerX = (minX + maxRight) / 2;
    const minY = Math.min(...selectedItems.map((i) => i.y));
    const maxBottom = Math.max(
      ...selectedItems.map((i) => i.y + estimateCanvasItemHeight(i)),
    );
    const centerY = (minY + maxBottom) / 2;

    updateItems((item) => {
      if (!activeSet.has(item.id)) return item;
      const itemH = estimateCanvasItemHeight(item);
      if (mode === "left") return { ...item, x: round2(minX) };
      if (mode === "right")
        return { ...item, x: round2(clamp(maxRight - item.w, 0, 100 - item.w)) };
      if (mode === "centerX")
        return {
          ...item,
          x: round2(clamp(centerX - item.w / 2, 0, 100 - item.w)),
        };
      if (mode === "top") return { ...item, y: round2(minY) };
      if (mode === "centerY")
        return { ...item, y: round2(Math.max(0, centerY - itemH / 2)) };
      return { ...item, y: round2(Math.max(0, maxBottom - itemH)) };
    });
  };

  const distributeSelection = (axis: "horizontal" | "vertical") => {
    if (selectedItems.length < 3) return;
    if (axis === "horizontal") {
      const sorted = [...selectedItems].sort((a, b) => a.x - b.x);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const totalSpan = last.x + last.w - first.x;
      const sumWidths = sorted.reduce((acc, i) => acc + i.w, 0);
      const gap = (totalSpan - sumWidths) / (sorted.length - 1);
      const nextXMap = new Map<string, number>();
      let cursor = first.x;
      for (const item of sorted) {
        nextXMap.set(item.id, round2(clamp(cursor, 0, 100 - item.w)));
        cursor += item.w + gap;
      }
      updateItems((item) => {
        const nx = nextXMap.get(item.id);
        return nx !== undefined ? { ...item, x: nx } : item;
      });
    } else {
      const sorted = [...selectedItems].sort((a, b) => a.y - b.y);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const lastH = estimateCanvasItemHeight(last);
      const totalSpan = last.y + lastH - first.y;
      const sumHeights = sorted.reduce(
        (acc, i) => acc + estimateCanvasItemHeight(i),
        0,
      );
      const gap = (totalSpan - sumHeights) / (sorted.length - 1);
      const nextYMap = new Map<string, number>();
      let cursor = first.y;
      for (const item of sorted) {
        nextYMap.set(item.id, round2(Math.max(0, cursor)));
        cursor += estimateCanvasItemHeight(item) + gap;
      }
      updateItems((item) => {
        const ny = nextYMap.get(item.id);
        return ny !== undefined ? { ...item, y: ny } : item;
      });
    }
  };

  const cellPx = boardWidth / gridColumns;
  const totalHeightUnits = computeCanvasHeight(canvas, 14);
  const boardHeightPx = Math.max(560, (totalHeightUnits / 100) * boardWidth);
  const selectedEmbed =
    selectedItem?.type === "video" ? parseVideoEmbed(selectedItem.href) : null;

  const allSelectedFrameless =
    selectedItems.length > 0 &&
    selectedItems.every((i) => i.frameless ?? Boolean(pageFrameless));
  const allSelectedHighlight =
    selectedItems.length > 0 && selectedItems.every((i) => Boolean(i.highlight));

  const groupBounds = isMultiSelected
    ? (() => {
        const minX = Math.min(...selectedItems.map((i) => i.x));
        const minY = Math.min(...selectedItems.map((i) => i.y));
        const maxRight = Math.max(...selectedItems.map((i) => i.x + i.w));
        const maxBottom = Math.max(
          ...selectedItems.map((i) => i.y + estimateCanvasItemHeight(i)),
        );
        return {
          x: minX,
          y: minY,
          w: maxRight - minX,
          h: maxBottom - minY,
        };
      })()
    : null;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
      {/* Barra Lateral Fixa */}
      <aside className="space-y-4 rounded-2xl border-2 border-ink bg-cream p-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
        {/* Desfazer / Refazer */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={historyCounts.past === 0}
            onClick={handleUndo}
            className="h-8 rounded-xl border-2 border-ink bg-cream text-[11px] font-bold uppercase"
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 className="mr-1.5 size-3.5" />
            Desfazer
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={historyCounts.future === 0}
            onClick={handleRedo}
            className="h-8 rounded-xl border-2 border-ink bg-cream text-[11px] font-bold uppercase"
            title="Refazer (Ctrl+Shift+Z)"
          >
            <Redo2 className="mr-1.5 size-3.5" />
            Refazer
          </Button>
        </div>

        {/* Ferramentas de inserção */}
        <div className="border-t border-ink/15 pt-4">
          <p className="text-[10px] font-bold uppercase tracking-[1px] text-ink/60">
            Inserir
          </p>
          <div className="mt-2 grid grid-cols-1 gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) void handleUploadFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              size="sm"
              disabled={isUploading}
              onClick={() => {
                setToolMode("select");
                fileInputRef.current?.click();
              }}
              className="w-full justify-start rounded-xl border-2 border-ink bg-blue text-xs font-bold uppercase tracking-[0.6px] text-cream hover:bg-blue/90"
            >
              <ImagePlus className="mr-2 size-4" />
              {isUploading ? "Enviando..." : "Adicionar Imagens"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setToolMode((m) =>
                  m === "place-text" ? "select" : "place-text",
                )
              }
              className={cn(
                "w-full justify-start rounded-xl border-2 text-xs font-bold uppercase tracking-[0.6px]",
                toolMode === "place-text"
                  ? "border-ink bg-ink text-cream hover:bg-ink/90 hover:text-cream"
                  : "border-ink bg-cream text-ink hover:bg-ink/5",
              )}
            >
              <Type className="mr-2 size-4" />
              {toolMode === "place-text"
                ? "Clique no canvas..."
                : "Adicionar Texto"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddVideo}
              className="w-full justify-start rounded-xl border-2 border-ink bg-cream text-xs font-bold uppercase tracking-[0.6px]"
            >
              <Film className="mr-2 size-4" />
              Adicionar Vídeo
            </Button>
          </div>
        </div>

        {/* Controles da grade quadrada */}
        <div className="border-t border-ink/15 pt-4">
          <p className="text-[10px] font-bold uppercase tracking-[1px] text-ink/60">
            Grade Quadrada
          </p>

          <button
            type="button"
            onClick={() => setGridEnabled((g) => !g)}
            className={cn(
              "mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-[11px] font-bold uppercase transition-colors",
              gridEnabled
                ? "border-ink bg-ink text-cream"
                : "border-ink/40 bg-cream text-ink",
            )}
            title="Ativa ou desativa a grade visível e o alinhamento na grade (segure Alt ao arrastar para mover livremente)"
          >
            <Grid className="size-3.5" />
            Grade {gridEnabled ? "ON" : "OFF"}
          </button>

          <div className="mt-2 flex items-center overflow-hidden rounded-xl border-2 border-ink">
            {SQUARE_GRID_PRESETS.map((cols) => (
              <button
                key={cols}
                type="button"
                onClick={() =>
                  onChange({
                    ...canvas,
                    gridColumns: cols,
                    snapStepY: round2(100 / cols),
                  })
                }
                className={cn(
                  "flex-1 py-1.5 text-[11px] font-bold uppercase",
                  gridColumns === cols
                    ? "bg-blue text-cream"
                    : "bg-cream text-ink hover:bg-ink/5",
                )}
              >
                {cols}×
              </button>
            ))}
          </div>
        </div>

        {/* Idioma do canvas */}
        <div className="border-t border-ink/15 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[1px] text-ink/60">
              Idioma do Canvas
            </span>
            <div className="flex items-center gap-1">
              {(["pt-BR", "en"] as const).map((lng) => (
                <button
                  key={lng}
                  type="button"
                  onClick={() => setInspectorLang(lng)}
                  className={cn(
                    "rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase",
                    inspectorLang === lng
                      ? "border-ink bg-ink text-cream"
                      : "border-ink/30 bg-cream text-ink",
                  )}
                >
                  {lng}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Inspetor (seleção múltipla ou única) */}
        <div className="border-t border-ink/15 pt-4">
          {isMultiSelected ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.8px]">
                  <Layers className="size-3.5 text-blue" />
                  {selectedItems.length} itens selecionados
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => deleteItems(selectedIds)}
                  className="h-7 w-7 rounded-lg border-ink text-destructive hover:bg-destructive hover:text-cream"
                  title="Excluir selecionados"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>

              {/* Alinhamento em grupo */}
              <div>
                <Label className="text-[10px] font-bold uppercase">
                  Alinhar Seleção
                </Label>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => alignSelection("left")}
                    className="h-8 w-full rounded-lg border-ink"
                    title="Alinhar à esquerda"
                  >
                    <AlignStartVertical className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => alignSelection("centerX")}
                    className="h-8 w-full rounded-lg border-ink"
                    title="Centralizar horizontalmente (eixo X)"
                  >
                    <AlignCenterVertical className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => alignSelection("right")}
                    className="h-8 w-full rounded-lg border-ink"
                    title="Alinhar à direita"
                  >
                    <AlignEndVertical className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => alignSelection("top")}
                    className="h-8 w-full rounded-lg border-ink"
                    title="Alinhar pelo topo"
                  >
                    <AlignStartHorizontal className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => alignSelection("centerY")}
                    className="h-8 w-full rounded-lg border-ink"
                    title="Centralizar verticalmente (meio Y)"
                  >
                    <AlignCenterHorizontal className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => alignSelection("bottom")}
                    className="h-8 w-full rounded-lg border-ink"
                    title="Alinhar pela base"
                  >
                    <AlignEndHorizontal className="size-3.5" />
                  </Button>
                </div>

                {selectedItems.length >= 3 && (
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => distributeSelection("horizontal")}
                      className="h-8 rounded-lg border-ink text-[10px] font-bold"
                      title="Distribuir espaçamento horizontal igual"
                    >
                      <AlignHorizontalSpaceAround className="mr-1 size-3.5" />
                      Espaçar H
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => distributeSelection("vertical")}
                      className="h-8 rounded-lg border-ink text-[10px] font-bold"
                      title="Distribuir espaçamento vertical igual"
                    >
                      <AlignVerticalSpaceAround className="mr-1 size-3.5" />
                      Espaçar V
                    </Button>
                  </div>
                )}
              </div>

              {/* Camadas em grupo */}
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => changeLayerForSelection("front")}
                  className="h-8 rounded-lg border-ink text-[11px] font-bold"
                >
                  <ArrowUpToLine className="mr-1 size-3.5" />
                  Frente
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => changeLayerForSelection("back")}
                  className="h-8 rounded-lg border-ink text-[11px] font-bold"
                >
                  <ArrowDownToLine className="mr-1 size-3.5" />
                  Trás
                </Button>
              </div>

              {/* Estilo em lote */}
              <div className="space-y-2 rounded-xl border border-ink/20 p-2.5">
                <label className="flex items-center justify-between text-xs font-bold">
                  <span>Sem borda</span>
                  <Switch
                    checked={allSelectedFrameless}
                    onCheckedChange={(checked) => {
                      const set = new Set(selectedIds);
                      updateItems((item) =>
                        set.has(item.id)
                          ? { ...item, frameless: checked }
                          : item,
                      );
                    }}
                  />
                </label>
                <label className="flex items-center justify-between text-xs font-bold">
                  <span>Faixa rosa</span>
                  <Switch
                    checked={allSelectedHighlight}
                    onCheckedChange={(checked) => {
                      const set = new Set(selectedIds);
                      updateItems((item) =>
                        set.has(item.id)
                          ? { ...item, highlight: checked }
                          : item,
                      );
                    }}
                  />
                </label>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => deleteItems(selectedIds)}
                className="h-8 w-full rounded-lg border-ink text-[11px] font-bold text-destructive hover:bg-destructive hover:text-cream"
              >
                <Trash2 className="mr-1.5 size-3.5" />
                Excluir selecionados ({selectedItems.length})
              </Button>
            </div>
          ) : selectedItem ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.8px]">
                  <Layers className="size-3.5 text-blue" />
                  {ITEM_TYPE_LABELS[selectedItem.type]} · camada{" "}
                  {selectedItem.zIndex}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => deleteItems([selectedItem.id])}
                  className="h-7 w-7 rounded-lg border-ink text-destructive hover:bg-destructive hover:text-cream"
                  title="Excluir item"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>

              {/* X / Y / Largura */}
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <Label className="text-[10px] font-bold uppercase">X %</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min={0}
                    max={round2(100 - selectedItem.w)}
                    value={selectedItem.x}
                    onChange={(e) =>
                      updateItem(selectedItem.id, {
                        x: clamp(
                          Number(e.target.value) || 0,
                          0,
                          100 - selectedItem.w,
                        ),
                      })
                    }
                    className="mt-1 h-8 rounded-lg border-ink bg-cream px-2 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[10px] font-bold uppercase">Y</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min={0}
                    value={selectedItem.y}
                    onChange={(e) =>
                      updateItem(selectedItem.id, {
                        y: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 h-8 rounded-lg border-ink bg-cream px-2 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[10px] font-bold uppercase">
                    Larg. %
                  </Label>
                  <Input
                    type="number"
                    step="0.5"
                    min={8}
                    max={100}
                    value={selectedItem.w}
                    onChange={(e) => {
                      const nextW = clamp(Number(e.target.value) || 20, 8, 100);
                      updateItem(selectedItem.id, {
                        w: nextW,
                        x: clamp(selectedItem.x, 0, 100 - nextW),
                      });
                    }}
                    className="mt-1 h-8 rounded-lg border-ink bg-cream px-2 text-xs"
                  />
                </div>
              </div>

              {/* Ordem de camadas */}
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => changeLayerForSelection("front")}
                  className="h-8 rounded-lg border-ink text-[11px] font-bold"
                >
                  <ArrowUpToLine className="mr-1 size-3.5" />
                  Frente
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => changeLayerForSelection("back")}
                  className="h-8 rounded-lg border-ink text-[11px] font-bold"
                >
                  <ArrowDownToLine className="mr-1 size-3.5" />
                  Trás
                </Button>
              </div>

              {/* Borda e destaque */}
              <div className="space-y-2 rounded-xl border border-ink/20 p-2.5">
                <label className="flex items-center justify-between text-xs font-bold">
                  <span>Sem borda</span>
                  <Switch
                    checked={selectedItem.frameless ?? Boolean(pageFrameless)}
                    onCheckedChange={(checked) =>
                      updateItem(selectedItem.id, { frameless: checked })
                    }
                  />
                </label>
                <label className="flex items-center justify-between text-xs font-bold">
                  <span>Faixa rosa</span>
                  <Switch
                    checked={Boolean(selectedItem.highlight)}
                    onCheckedChange={(checked) =>
                      updateItem(selectedItem.id, { highlight: checked })
                    }
                  />
                </label>
              </div>

              {/* Legenda da imagem */}
              {selectedItem.type === "image" && (
                <div>
                  <Label className="text-[10px] font-bold uppercase">
                    Legenda ({inspectorLang})
                  </Label>
                  <Input
                    value={selectedItem.caption?.[inspectorLang] ?? ""}
                    placeholder="Legenda opcional"
                    onChange={(e) =>
                      updateItem(selectedItem.id, {
                        caption: {
                          ...(selectedItem.caption ?? emptyLocalizedText()),
                          [inspectorLang]: e.target.value,
                        },
                      })
                    }
                    className="mt-1 h-8 rounded-lg border-ink bg-cream text-xs"
                  />
                </div>
              )}

              {/* Propriedades de texto */}
              {selectedItem.type === "text" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] font-bold uppercase">
                      Alinhamento
                    </Label>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { val: "left", Icon: AlignLeft },
                          { val: "center", Icon: AlignCenter },
                          { val: "right", Icon: AlignRight },
                        ] as const
                      ).map(({ val, Icon }) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            updateItem(selectedItem.id, { align: val })
                          }
                          className={cn(
                            "rounded-lg border p-1.5",
                            (selectedItem.align ?? "left") === val
                              ? "border-ink bg-ink text-cream"
                              : "border-ink/30 bg-cream text-ink",
                          )}
                        >
                          <Icon className="size-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setEditingTextId((cur) =>
                        cur === selectedItem.id ? null : selectedItem.id,
                      )
                    }
                    className="h-8 w-full rounded-lg border-ink text-[11px] font-bold"
                  >
                    {editingTextId === selectedItem.id ? (
                      <>
                        <Check className="mr-1.5 size-3.5" />
                        Concluir edição
                      </>
                    ) : (
                      <>
                        <Pencil className="mr-1.5 size-3.5" />
                        Editar texto no canvas
                      </>
                    )}
                  </Button>
                </div>
              )}

              {/* Propriedades de vídeo */}
              {selectedItem.type === "video" && (
                <div className="space-y-2">
                  <div>
                    <div className="flex items-center justify-between">
                      <Label className="text-[10px] font-bold uppercase">
                        Link do Vídeo (YouTube / Vimeo)
                      </Label>
                      {selectedItem.href && (
                        <span className="rounded bg-blue/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-blue">
                          {selectedEmbed?.provider
                            ? `embed ${selectedEmbed.provider}`
                            : "link externo"}
                        </span>
                      )}
                    </div>
                    <Input
                      value={selectedItem.href ?? ""}
                      placeholder="https://vimeo.com/... ou https://youtu.be/..."
                      onChange={(e) =>
                        updateItem(selectedItem.id, { href: e.target.value })
                      }
                      className="mt-1 h-8 rounded-lg border-ink bg-cream text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-[10px] font-bold uppercase">
                      Capa do Vídeo
                    </Label>
                    <div className="mt-1 flex gap-1.5">
                      <Input
                        value={selectedItem.poster ?? ""}
                        placeholder="URL da capa"
                        onChange={(e) =>
                          updateItem(selectedItem.id, {
                            poster: e.target.value,
                          })
                        }
                        className="h-8 rounded-lg border-ink bg-cream text-xs"
                      />
                      <label className="inline-flex h-8 shrink-0 cursor-pointer items-center rounded-lg border-2 border-ink px-2 text-[11px] font-bold hover:bg-ink/5">
                        <Upload className="size-3.5" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const res = await uploadProjectAsset(slug, file);
                              onTrackDeletedAsset?.(
                                selectedItem.posterStoragePath,
                              );
                              updateItem(selectedItem.id, {
                                poster: res.url,
                                posterStoragePath: res.storagePath,
                                naturalAspectRatio: res.aspectRatio ?? 16 / 9,
                              });
                              toast.success("Capa do vídeo enviada");
                            } catch {
                              toast.error("Falha ao enviar capa do vídeo");
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <Label className="text-[10px] font-bold uppercase">
                      Legenda ({inspectorLang})
                    </Label>
                    <Input
                      value={selectedItem.caption?.[inspectorLang] ?? ""}
                      onChange={(e) =>
                        updateItem(selectedItem.id, {
                          caption: {
                            ...(selectedItem.caption ?? emptyLocalizedText()),
                            [inspectorLang]: e.target.value,
                          },
                        })
                      }
                      className="mt-1 h-8 rounded-lg border-ink bg-cream text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5 text-xs text-ink/65">
              <p className="font-bold uppercase tracking-[0.6px] text-ink">
                {canvas.items.length}{" "}
                {canvas.items.length === 1
                  ? "item no canvas"
                  : "itens no canvas"}
              </p>
              <p>
                • Arraste no fundo ou use{" "}
                <kbd className="rounded border px-1">Shift</kbd>+clique para
                selecionar vários itens.
                <br />• Dê clique duplo no texto para editar na hora.
                <br />• Segure <kbd className="rounded border px-1">Alt</kbd> ao
                arrastar para inverter o alinhamento.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Área interativa do Canvas */}
      <div className="space-y-2">
        {toolMode === "place-text" && (
          <div className="flex items-center justify-between rounded-xl border-2 border-ink bg-blue px-4 py-2 text-xs font-bold text-cream">
            <span>
              Clique em qualquer lugar do canvas para posicionar o texto e
              começar a digitar.
            </span>
            <button
              type="button"
              onClick={() => setToolMode("select")}
              className="rounded-lg border border-cream/50 px-2 py-0.5 text-[11px] uppercase hover:bg-cream/15"
            >
              Cancelar (Esc)
            </button>
          </div>
        )}

        <div
          ref={boardRef}
          onPointerDown={startMarquee}
          onClick={handleBoardClick}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={cn(
            "relative isolate w-full select-none overflow-hidden rounded-2xl border-2 border-ink bg-cream transition-colors",
            toolMode === "place-text" && "cursor-crosshair",
            isDragOver && "border-blue bg-blue/5",
          )}
          style={{ height: `${boardHeightPx}px` }}
        >
          {/* Grade 1:1 quadrada */}
          {gridEnabled && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(17,17,17,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.08) 1px, transparent 1px)",
                backgroundSize: `${cellPx}px ${cellPx}px`,
              }}
            />
          )}

          {canvas.items.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center text-ink/50">
              <ImagePlus className="size-10" />
              <p className="mt-3 text-sm font-bold uppercase tracking-[1px]">
                Arraste imagens aqui ou use a barra lateral
              </p>
              <p className="mt-1 text-xs">
                Mova livremente, redimensione pelos cantos ou clique em
                Adicionar Texto para posicionar onde quiser.
              </p>
            </div>
          )}

          {canvas.items.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            const isSingleSelected = isSelected && selectedIds.length === 1;
            const isEditingInline =
              item.type === "text" && editingTextId === item.id;
            const topPx = (item.y / 100) * boardWidth;
            const alignClass =
              item.align === "center"
                ? "text-center"
                : item.align === "right"
                  ? "text-right"
                  : "text-left";

            return (
              <div
                key={item.id}
                onPointerDown={(e) => startMove(e, item)}
                onClick={(e) => {
                  if (toolMode === "place-text") return;
                  e.stopPropagation();
                }}
                onDoubleClick={(e) => {
                  if (item.type !== "text" || toolMode === "place-text") return;
                  e.stopPropagation();
                  setSelectedIds([item.id]);
                  setEditingTextId(item.id);
                }}
                className={cn(
                  "group absolute",
                  toolMode === "place-text"
                    ? "pointer-events-none"
                    : isEditingInline
                      ? "cursor-text"
                      : "cursor-grab active:cursor-grabbing",
                  isSelected
                    ? "ring-2 ring-blue ring-offset-2 ring-offset-cream"
                    : "hover:ring-2 hover:ring-ink/40",
                )}
                style={{
                  left: `${item.x}%`,
                  top: `${topPx}px`,
                  width: `${item.w}%`,
                  zIndex: item.zIndex,
                }}
              >
                {isEditingInline ? (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className={cn(
                      "rounded-xl bg-cream/95 p-2 shadow-sm",
                      item.highlight &&
                        "rounded-3xl border-2 border-ink bg-pink/20 p-4",
                    )}
                  >
                    <input
                      type="text"
                      value={item.heading?.[inspectorLang] ?? ""}
                      placeholder={`Título (${inspectorLang}) — opcional`}
                      onChange={(e) =>
                        updateItem(item.id, {
                          heading: {
                            ...(item.heading ?? emptyLocalizedText()),
                            [inspectorLang]: e.target.value,
                          },
                        })
                      }
                      style={{
                        fontSize: `${30 * (boardWidth / 1200)}px`,
                        lineHeight: 1.15,
                      }}
                      className={cn(
                        "w-full border-b border-ink/20 bg-transparent pb-1 font-display font-extrabold uppercase tracking-[-0.02em] outline-none placeholder:text-ink/35",
                        alignClass,
                      )}
                    />
                    <Textarea
                      autoFocus
                      rows={3}
                      value={item.body?.[inspectorLang] ?? ""}
                      placeholder={`Digite seu texto (${inspectorLang})...`}
                      onChange={(e) =>
                        updateItem(item.id, {
                          body: {
                            ...(item.body ?? emptyLocalizedText()),
                            [inspectorLang]: e.target.value,
                          },
                        })
                      }
                      style={{
                        fontSize: `${20 * (boardWidth / 1200)}px`,
                        lineHeight: 1.6,
                      }}
                      className={cn(
                        "mt-2 min-h-[72px] w-full resize-y border-0 bg-transparent p-0 shadow-none focus-visible:ring-0",
                        alignClass,
                      )}
                    />
                    <div className="mt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setEditingTextId(null)}
                        className="rounded-lg bg-ink px-2 py-0.5 text-[10px] font-bold uppercase text-cream"
                      >
                        Concluir (Esc)
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pointer-events-none">
                    <CanvasItemView
                      item={item}
                      pageFrameless={pageFrameless}
                      language={inspectorLang}
                      interactive={false}
                      canvasWidth={boardWidth}
                    />
                  </div>
                )}

                {/* Alças nos 4 cantos (apenas seleção única) */}
                {isSingleSelected && !isEditingInline && (
                  <>
                    {(
                      [
                        {
                          corner: "nw",
                          cls: "-left-2 -top-2 cursor-nwse-resize",
                        },
                        {
                          corner: "ne",
                          cls: "-right-2 -top-2 cursor-nesw-resize",
                        },
                        {
                          corner: "sw",
                          cls: "-bottom-2 -left-2 cursor-nesw-resize",
                        },
                        {
                          corner: "se",
                          cls: "-bottom-2 -right-2 cursor-nwse-resize",
                        },
                      ] as const
                    ).map(({ corner, cls }) => (
                      <button
                        key={corner}
                        type="button"
                        aria-label={`Redimensionar pelo canto ${corner}`}
                        onPointerDown={(e) => startResize(e, item, corner)}
                        className={cn(
                          "absolute z-50 h-4 w-4 rounded-full border-2 border-ink bg-cream shadow transition-transform hover:scale-125 hover:bg-blue",
                          cls,
                        )}
                      />
                    ))}
                    <span className="pointer-events-none absolute -top-7 left-0 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-cream">
                      {round2(item.x)}%, {round2(item.y)} · {round2(item.w)}%
                    </span>
                  </>
                )}
              </div>
            );
          })}

          {/* Moldura de redimensionamento em grupo (multi-seleção) */}
          {groupBounds && !marqueeRect && (
            <div
              className="pointer-events-none absolute z-[990] border-2 border-dashed border-blue"
              style={{
                left: `${groupBounds.x}%`,
                top: `${(groupBounds.y / 100) * boardWidth}px`,
                width: `${groupBounds.w}%`,
                height: `${(groupBounds.h / 100) * boardWidth}px`,
              }}
            >
              {(
                [
                  { corner: "nw", cls: "-left-2 -top-2 cursor-nwse-resize" },
                  { corner: "ne", cls: "-right-2 -top-2 cursor-nesw-resize" },
                  { corner: "sw", cls: "-bottom-2 -left-2 cursor-nesw-resize" },
                  {
                    corner: "se",
                    cls: "-bottom-2 -right-2 cursor-nwse-resize",
                  },
                ] as const
              ).map(({ corner, cls }) => (
                <button
                  key={`group-${corner}`}
                  type="button"
                  aria-label={`Redimensionar grupo pelo canto ${corner}`}
                  onPointerDown={(e) => startGroupResize(e, corner)}
                  className={cn(
                    "pointer-events-auto absolute h-4 w-4 rounded-full border-2 border-ink bg-cream shadow transition-transform hover:scale-125 hover:bg-blue",
                    cls,
                  )}
                />
              ))}
              <span className="pointer-events-none absolute -top-7 left-0 rounded bg-blue px-1.5 py-0.5 text-[10px] font-bold text-cream">
                {selectedItems.length} itens · {round2(groupBounds.w)}%
              </span>
            </div>
          )}

          {/* Guias magnéticas de alinhamento e espaçamento igual estilo Figma */}
          {snapGuides.map((guide, idx) =>
            guide.orientation === "vertical" ? (
              <div
                key={`v-${idx}`}
                aria-hidden
                className="pointer-events-none absolute z-[998] w-[1.5px] bg-[#FF493D]"
                style={{
                  left: `${guide.pos}%`,
                  top: `${(guide.start / 100) * boardWidth}px`,
                  height: `${Math.max(24, ((guide.end - guide.start) / 100) * boardWidth)}px`,
                }}
              />
            ) : guide.orientation === "horizontal" ? (
              <div
                key={`h-${idx}`}
                aria-hidden
                className="pointer-events-none absolute z-[998] h-[1.5px] bg-[#FF493D]"
                style={{
                  top: `${(guide.pos / 100) * boardWidth}px`,
                  left: `${guide.start}%`,
                  width: `${Math.max(2, guide.end - guide.start)}%`,
                }}
              />
            ) : (
              <div
                key={`sx-${idx}`}
                aria-hidden
                className="pointer-events-none absolute z-[998] flex items-center justify-center border-x-2 border-[#FF493D]"
                style={{
                  left: `${guide.start}%`,
                  top: `${(guide.y / 100) * boardWidth - 8}px`,
                  width: `${Math.max(0.5, guide.end - guide.start)}%`,
                  height: "16px",
                }}
              >
                <span className="h-[1.5px] w-full bg-[#FF493D]" />
                <span className="absolute rounded bg-[#FF493D] px-1 py-0.5 text-[9px] font-bold leading-none text-cream">
                  {guide.gap}%
                </span>
              </div>
            ),
          )}

          {/* Retângulo de seleção por arraste (marquee) */}
          {marqueeRect && (
            <div
              aria-hidden
              className="pointer-events-none absolute z-[999] rounded border-2 border-blue bg-blue/15"
              style={{
                left: `${marqueeRect.left}%`,
                top: `${(marqueeRect.top / 100) * boardWidth}px`,
                width: `${marqueeRect.width}%`,
                height: `${(marqueeRect.height / 100) * boardWidth}px`,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
