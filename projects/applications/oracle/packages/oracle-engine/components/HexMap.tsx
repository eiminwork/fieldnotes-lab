"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { realmFromCellId } from "@/lib/cell-helpers";
import { generateUnexploredTilePlaceholder } from "@/lib/constants";

const HEX_SIZE = 256;
const HEX_W = HEX_SIZE * 2;
const HEX_H = HEX_SIZE * 2;
const HEX_W_OFFSET = HEX_W * 0.75;
const HEX_H_OFFSET = HEX_H * 0.5;

const REALM_BORDER_COLORS: Record<string, string> = {
  murim: "#c39a3d",
  magic: "#8b5cf6",
  modern: "#22d3ee",
};

export function HexMap({
  knownCells,
  currentCellX,
  currentCellY,
  currentCellId,
  onTravel,
}: {
  knownCells: { id: string; x: number; y: number; name: string; realm: string; imageUrl: string | null }[];
  currentCellX: number;
  currentCellY: number;
  currentCellId: string | null;
  onTravel: (x: number, y: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ offsetX: 0, offsetY: 0, scale: 0.5 });
  const dragRef = useRef<{ startX: number; startY: number; offsetX: number; offsetY: number; dragging: boolean }>({
    startX: 0, startY: 0, offsetX: 0, offsetY: 0, dragging: false,
  });
  const imagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const animRef = useRef<number>(0);

  const cellToPixel = useCallback((col: number, row: number) => ({
    x: col * HEX_W_OFFSET + HEX_SIZE,
    y: row * HEX_H + (col % 2) * HEX_H_OFFSET + HEX_SIZE,
  }), []);

  const pixelToCell = useCallback((px: number, py: number): { col: number; row: number } | null => {
    const col = Math.round((px - HEX_SIZE) / HEX_W_OFFSET);
    const row = Math.round((py - HEX_SIZE - (col % 2) * HEX_H_OFFSET) / HEX_H);
    const center = cellToPixel(col, row);
    const dx = px - center.x;
    const dy = py - center.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > HEX_SIZE * 0.9) return null;
    return { col, row };
  }, [cellToPixel]);

  useEffect(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setView(v => ({ ...v, offsetX: rect.width / 2, offsetY: rect.height / 2 }));
  }, []);

  const minX = knownCells.length > 0 ? Math.min(...knownCells.map(c => c.x)) : -5;
  const maxX = knownCells.length > 0 ? Math.max(...knownCells.map(c => c.x)) : 5;
  const minY = knownCells.length > 0 ? Math.min(...knownCells.map(c => c.y)) : -5;
  const maxY = knownCells.length > 0 ? Math.max(...knownCells.map(c => c.y)) : 5;

  const cellMap = new Map<string, typeof knownCells[0]>();
  knownCells.forEach(c => cellMap.set(`${c.x},${c.y}`, c));

  const draw = useCallback((time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, rect.width, rect.height);

    ctx.save();
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);

    const hexPoints = (cx: number, cy: number): number[] => {
      const pts: number[] = [];
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 180) * (60 * i - 30);
        pts.push(cx + HEX_SIZE * Math.cos(angle));
        pts.push(cy + HEX_SIZE * Math.sin(angle));
      }
      return pts;
    };

    const drawHexPath = (ctx: CanvasRenderingContext2D, cx: number, cy: number) => {
      const pts = hexPoints(cx, cy);
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.closePath();
    };

    for (let col = minX; col <= maxX; col++) {
      for (let row = minY; row <= maxY; row++) {
        const key = `${col},${row}`;
        const cell = cellMap.get(key);
        const isCurrent = col === currentCellX && row === currentCellY;
        const pos = cellToPixel(col, row);

        drawHexPath(ctx, pos.x, pos.y);
        ctx.save();
        ctx.clip();

        if (cell?.imageUrl) {
          const img = imagesRef.current.get(cell.id);
          if (img) {
            ctx.drawImage(img, pos.x - HEX_SIZE, pos.y - HEX_SIZE, HEX_W, HEX_H);
          } else {
            ctx.fillStyle = "#1a150e";
            ctx.fillRect(pos.x - HEX_SIZE, pos.y - HEX_SIZE, HEX_W, HEX_H);
          }
        } else {
          const img = new Image();
          img.src = generateUnexploredTilePlaceholder(col, row);
          imagesRef.current.set(`unexplored-${key}`, img);
          ctx.fillStyle = "#0a0603";
          ctx.fillRect(pos.x - HEX_SIZE, pos.y - HEX_SIZE, HEX_W, HEX_H);
          ctx.fillStyle = "#c4a74720";
          ctx.font = "28px serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("?", pos.x, pos.y - 10);
          ctx.font = "16px monospace";
          ctx.fillStyle = "#c4a74710";
          ctx.fillText(`(${col}, ${row})`, pos.x, pos.y + 20);
        }

        ctx.restore();

        const realm = cell?.realm || realmFromCellId(cell?.id || `M-${col},${row}`);
        const borderColor = REALM_BORDER_COLORS[realm] || "#c39a3d";

        ctx.strokeStyle = isCurrent ? "#ffd700" : borderColor;
        ctx.lineWidth = isCurrent ? 4 : 2;
        ctx.stroke();

        if (isCurrent) {
          ctx.shadowColor = "#ffd700";
          ctx.shadowBlur = 20;
          ctx.strokeStyle = "#ffd700";
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        if (cell?.name) {
          ctx.fillStyle = "#e9dfc4";
          ctx.font = "bold 14px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.shadowColor = "rgba(0,0,0,0.8)";
          ctx.shadowBlur = 4;
          ctx.fillText(cell.name, pos.x, pos.y - HEX_SIZE * 0.5);
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#8a7f65";
          ctx.font = "11px monospace";
          ctx.textBaseline = "top";
          ctx.fillText(`(${col}, ${row})`, pos.x, pos.y - HEX_SIZE * 0.5 + 18);
        }
      }
    }

    ctx.restore();
    animRef.current = requestAnimationFrame(draw);
  }, [view, knownCells, currentCellX, currentCellY, cellToPixel, minX, maxX, minY, maxY, cellMap]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setView(v => ({ ...v, scale: Math.max(0.15, Math.min(2, v.scale * delta)) }));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    dragRef.current.startX = e.clientX;
    dragRef.current.startY = e.clientY;
    dragRef.current.offsetX = view.offsetX;
    dragRef.current.offsetY = view.offsetY;
    dragRef.current.dragging = false;
  }, [view.offsetX, view.offsetY]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragRef.current.dragging = true;
      setView(v => ({
        ...v,
        offsetX: dragRef.current.offsetX + dx,
        offsetY: dragRef.current.offsetY + dy,
      }));
    }
  }, []);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    if (!dragRef.current.dragging && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const px = (e.clientX - rect.left - view.offsetX) / view.scale + HEX_SIZE;
      const py = (e.clientY - rect.top - view.offsetY) / view.scale + HEX_SIZE;
      const cell = pixelToCell(px, py);
      if (cell && !(cell.col === currentCellX && cell.row === currentCellY)) {
        const key = `${cell.col},${cell.row}`;
        if (cellMap.has(key)) {
          onTravel(cell.col, cell.row);
        }
      }
    }
    dragRef.current.dragging = false;
  }, [view, pixelToCell, currentCellX, currentCellY, onTravel, cellMap]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "70vh",
        overflow: "hidden",
        position: "relative",
        background: "#0a0603",
        borderRadius: "8px",
        border: "1px solid rgba(233,223,196,0.14)",
        cursor: "grab",
      }}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => { dragRef.current.dragging = false; }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: "100%", display: "block" }}
      />
      <div style={{
        position: "absolute", bottom: 8, right: 8,
        fontFamily: "'JetBrains Mono',monospace", fontSize: "0.6rem",
        color: "#8a7f65", background: "rgba(0,0,0,0.6)", padding: "4px 8px", borderRadius: 4,
      }}>
        Drag to pan · Scroll to zoom · Click to travel
      </div>
    </div>
  );
}