'use client';

import { useEffect, useRef } from 'react';

const PALETTE = [
  '#0f5f5a', // deep teal
  '#13736a', // emerald teal
  '#0c4d4a', // dark pine teal
  '#1d8278', // seafoam teal
  '#2f6fae', // muted cobalt
  '#4584c4', // soft periwinkle blue
  '#224f9c', // deep royal blue
  '#176468', // ocean slate
];

interface Point {
  x: number;
  y: number;
  color: string;
}

export function MosaicBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderMosaic = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Render Voronoi grid at a balanced internal resolution for crisp edges + fast load
      const scale = 0.5;
      const cw = Math.max(1, Math.floor(width * scale));
      const ch = Math.max(1, Math.floor(height * scale));

      canvas.width = cw;
      canvas.height = ch;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      // Seed points using jittered grid so tiles look organic & evenly distributed
      const cellSize = Math.max(38, Math.floor(Math.min(cw, ch) / 14));
      const cols = Math.ceil(cw / cellSize) + 2;
      const rows = Math.ceil(ch / cellSize) + 2;
      const points: Point[] = [];

      // Deterministic-feeling random per reload
      for (let r = -1; r < rows; r++) {
        for (let c = -1; c < cols; c++) {
          const jitterX = (Math.random() - 0.5) * cellSize * 0.9;
          const jitterY = (Math.random() - 0.5) * cellSize * 0.9;
          // Cluster blues subtly like the reference image
          const wave = Math.sin(c * 0.45) * Math.cos(r * 0.45);
          const color =
            wave > 0.35
              ? PALETTE[4 + Math.floor(Math.random() * 3)]
              : PALETTE[Math.floor(Math.random() * 4)];

          points.push({
            x: c * cellSize + cellSize / 2 + jitterX,
            y: r * cellSize + cellSize / 2 + jitterY,
            color,
          });
        }
      }

      const imgData = ctx.createImageData(cw, ch);
      const data = imgData.data;

      // Pre-parse hex colors to RGB
      const rgbPoints = points.map((p) => {
        const num = parseInt(p.color.slice(1), 16);
        return {
          x: p.x,
          y: p.y,
          r: (num >> 16) & 255,
          g: (num >> 8) & 255,
          b: num & 255,
        };
      });

      // Grout color (warm pale stone)
      const groutR = 196;
      const groutG = 212;
      const groutB = 200;

      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          let d1 = Infinity;
          let d2 = Infinity;
          let closest = rgbPoints[0];

          for (let i = 0; i < rgbPoints.length; i++) {
            const p = rgbPoints[i];
            const dx = x - p.x;
            const dy = y - p.y;
            const dist = dx * dx + dy * dy;
            if (dist < d1) {
              d2 = d1;
              d1 = dist;
              closest = p;
            } else if (dist < d2) {
              d2 = dist;
            }
          }

          const edgeDist = Math.sqrt(d2) - Math.sqrt(d1);
          const idx = (y * cw + x) * 4;

          if (edgeDist < 1.35) {
            // Crisp grout border
            data[idx] = groutR;
            data[idx + 1] = groutG;
            data[idx + 2] = groutB;
            data[idx + 3] = 255;
          } else {
            // Subtle stone/glass grain & soft center highlight
            const grain = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
            const noise = (Math.abs(grain) - 0.5) * 14;
            const bevel = Math.min(1, edgeDist / 10) * 12 - 6;

            data[idx] = Math.max(0, Math.min(255, closest.r + noise + bevel));
            data[idx + 1] = Math.max(0, Math.min(255, closest.g + noise + bevel));
            data[idx + 2] = Math.max(0, Math.min(255, closest.b + noise + bevel));
            data[idx + 3] = 255;
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
      // Suppress unused warning
      void dpr;
    };

    renderMosaic();
    window.addEventListener('resize', renderMosaic);
    return () => window.removeEventListener('resize', renderMosaic);
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <canvas ref={canvasRef} className="w-full h-full object-cover" />
      {/* Subtle dark veil so typography stays crisp and readable */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(8,36,36,0.42)_0%,rgba(6,24,26,0.68)_100%)]" />
    </div>
  );
}
