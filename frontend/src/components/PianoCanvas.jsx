import { useEffect, useRef } from 'react';
import { MAX_MIDI, MIN_MIDI } from '../engine/midiInput';

const BLACK_SEMITONES = new Set([1, 3, 6, 8, 10]);
const WHITE_KEY_COUNT = 36; // C2..C7 inclusive
const LOOKAHEAD_MS = 2200; // Time window visible above Hit Line

function isBlackKey(midi) {
  return BLACK_SEMITONES.has(midi % 12);
}

/**
 * Compute exact x & width for every MIDI key 36..96 scaled to canvas width.
 */
function buildKeyLayout(canvasWidth) {
  const whiteW = canvasWidth / WHITE_KEY_COUNT;
  const blackW = whiteW * 0.62;
  const keys = new Map();

  let whiteIndex = 0;
  for (let midi = MIN_MIDI; midi <= MAX_MIDI; midi++) {
    if (!isBlackKey(midi)) {
      keys.set(midi, {
        midi,
        isBlack: false,
        x: whiteIndex * whiteW,
        width: whiteW,
      });
      whiteIndex++;
    } else {
      // Black key sits straddling the boundary between previous white key and next white key
      const x = whiteIndex * whiteW - blackW / 2;
      keys.set(midi, {
        midi,
        isBlack: true,
        x,
        width: blackW,
      });
    }
  }

  return { keys, whiteW, blackW };
}

export default function PianoCanvas({
  notes = [],
  currentTimeMs = 0,
  activeNotes,
  particles = [],
  onPointerNoteOn,
  onPointerNoteOff,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const layoutRef = useRef(null);
  const pointerMidiRef = useRef(null);

  // Keep latest props in refs for smooth 60 FPS animation loop without re-binding RAF
  const stateRef = useRef({ notes, currentTimeMs, activeNotes, particles });
  useEffect(() => {
    stateRef.current = { notes, currentTimeMs, activeNotes, particles };
  }, [notes, currentTimeMs, activeNotes, particles]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      layoutRef.current = {
        width: rect.width,
        height: rect.height,
        dpr,
        ...buildKeyLayout(rect.width),
      };
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    let rafId = 0;

    const render = () => {
      const layout = layoutRef.current;
      const ctx = canvas.getContext('2d');
      if (!layout || !ctx) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const { width, height, dpr, keys } = layout;
      const { notes: curNotes, currentTimeMs: nowMs, activeNotes: pressed, particles: fx } =
        stateRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Background
      ctx.fillStyle = '#0b0f19';
      ctx.fillRect(0, 0, width, height);

      const keyboardHeight = Math.max(96, Math.min(150, height * 0.22));
      const hitLineY = height - keyboardHeight;
      const pixelsPerMs = hitLineY / LOOKAHEAD_MS;

      // 2. Subtle vertical lane dividers (highlight C octaves)
      for (let midi = MIN_MIDI; midi <= MAX_MIDI; midi++) {
        const k = keys.get(midi);
        if (!k || k.isBlack) continue;
        const isC = midi % 12 === 0;
        ctx.strokeStyle = isC ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.045)';
        ctx.lineWidth = isC ? 1.2 : 1;
        ctx.beginPath();
        ctx.moveTo(k.x, 0);
        ctx.lineTo(k.x, hitLineY);
        ctx.stroke();
      }

      // 3. Active key vertical column glow
      if (pressed && pressed.size > 0) {
        for (const midi of pressed) {
          const k = keys.get(midi);
          if (!k) continue;
          const grad = ctx.createLinearGradient(0, 0, 0, hitLineY);
          grad.addColorStop(0, 'rgba(6, 182, 212, 0)');
          grad.addColorStop(1, 'rgba(6, 182, 212, 0.16)');
          ctx.fillStyle = grad;
          ctx.fillRect(k.x, 0, k.width, hitLineY);
        }
      }

      // 4. Falling notes
      const windowStart = nowMs - 250;
      const windowEnd = nowMs + LOOKAHEAD_MS + 100;

      for (let i = 0; i < curNotes.length; i++) {
        const note = curNotes[i];
        const noteEnd = note.timeMs + note.durationMs;
        if (noteEnd < windowStart) continue;
        if (note.timeMs > windowEnd) break; // notes are sorted by timeMs

        const k = keys.get(note.midi);
        if (!k) continue;

        const bottomY = hitLineY - (note.timeMs - nowMs) * pixelsPerMs;
        const rawHeight = note.durationMs * pixelsPerMs;
        const noteH = Math.max(12, rawHeight);
        const topY = bottomY - noteH;

        if (bottomY < 0 || topY > hitLineY) continue;

        const clampedBottom = Math.min(bottomY, hitLineY);
        const clampedTop = Math.max(0, topY);
        const drawH = clampedBottom - clampedTop;
        if (drawH <= 1) continue;

        const pad = k.isBlack ? 1 : 1.5;
        const nx = k.x + pad;
        const nw = Math.max(4, k.width - pad * 2);
        const radius = Math.min(5, nw / 3, drawH / 2);

        const isLeft = note.hand === 'left';
        const isHit = note.status === 'hit';
        const isMissed = note.status === 'missed';

        ctx.save();
        if (isMissed) {
          ctx.globalAlpha = 0.28;
        } else if (isHit) {
          ctx.globalAlpha = 0.45;
        }

        const grad = ctx.createLinearGradient(nx, clampedTop, nx, clampedBottom);
        if (isLeft) {
          grad.addColorStop(0, '#22d3ee');
          grad.addColorStop(1, '#0891b2');
        } else {
          grad.addColorStop(0, '#ec4899');
          grad.addColorStop(1, '#9333ea');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(nx, clampedTop, nw, drawH, radius);
        ctx.fill();

        // Crisp top highlight
        if (!isMissed) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
          ctx.beginPath();
          ctx.roundRect(nx + 1, clampedTop + 1, Math.max(2, nw - 2), Math.min(3, drawH), 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Glowing Hit Line
      ctx.save();
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, hitLineY);
      ctx.lineTo(width, hitLineY);
      ctx.stroke();
      ctx.restore();

      // 6. Hit particles (if any)
      if (fx && fx.length > 0) {
        const nowPerf = performance.now();
        for (let i = 0; i < fx.length; i++) {
          const p = fx[i];
          const age = (nowPerf - p.createdAt) / p.lifeMs;
          if (age < 0 || age >= 1) continue;
          const k = keys.get(p.midi);
          if (!k) continue;
          const cx = k.x + k.width / 2 + p.vx * age;
          const cy = hitLineY + p.vy * age;
          ctx.save();
          ctx.globalAlpha = 1 - age;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(cx, cy, p.size * (1 - age * 0.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 7. Bottom 61-key Piano Keyboard
      // Keybed shadow
      ctx.fillStyle = '#050811';
      ctx.fillRect(0, hitLineY, width, keyboardHeight);

      // Draw White Keys first
      for (let midi = MIN_MIDI; midi <= MAX_MIDI; midi++) {
        const k = keys.get(midi);
        if (!k || k.isBlack) continue;
        const isPressed = pressed?.has(midi);

        const kx = k.x + 0.75;
        const kw = Math.max(2, k.width - 1.5);
        const kh = keyboardHeight - 2;

        if (isPressed) {
          const g = ctx.createLinearGradient(0, hitLineY, 0, hitLineY + kh);
          g.addColorStop(0, '#22d3ee');
          g.addColorStop(1, '#0284c7');
          ctx.fillStyle = g;
        } else {
          const g = ctx.createLinearGradient(0, hitLineY, 0, hitLineY + kh);
          g.addColorStop(0, '#e2e8f0');
          g.addColorStop(0.15, '#f8fafc');
          g.addColorStop(1, '#cbd5e1');
          ctx.fillStyle = g;
        }

        ctx.beginPath();
        ctx.roundRect(kx, hitLineY + 1, kw, kh, [0, 0, 4, 4]);
        ctx.fill();

        // Octave label on C keys
        if (midi % 12 === 0) {
          const octave = Math.floor(midi / 12) - 1;
          ctx.fillStyle = isPressed ? '#ffffff' : '#64748b';
          ctx.font = `600 ${Math.max(9, Math.min(11, kw * 0.45))}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(`C${octave}`, k.x + k.width / 2, hitLineY + kh - 8);
        }
      }

      // Draw Black Keys on top
      const blackH = keyboardHeight * 0.61;
      for (let midi = MIN_MIDI; midi <= MAX_MIDI; midi++) {
        const k = keys.get(midi);
        if (!k || !k.isBlack) continue;
        const isPressed = pressed?.has(midi);

        if (isPressed) {
          const g = ctx.createLinearGradient(0, hitLineY, 0, hitLineY + blackH);
          g.addColorStop(0, '#ec4899');
          g.addColorStop(1, '#9333ea');
          ctx.fillStyle = g;
        } else {
          const g = ctx.createLinearGradient(0, hitLineY, 0, hitLineY + blackH);
          g.addColorStop(0, '#0f172a');
          g.addColorStop(0.85, '#1e293b');
          g.addColorStop(1, '#020617');
          ctx.fillStyle = g;
        }

        ctx.beginPath();
        ctx.roundRect(k.x, hitLineY + 1, k.width, blackH, [0, 0, 3, 3]);
        ctx.fill();

        ctx.strokeStyle = isPressed ? '#f472b6' : '#334155';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  // Pointer interaction on the bottom piano keys
  const findKeyAtPoint = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const layout = layoutRef.current;
    if (!canvas || !layout) return null;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const keyboardHeight = Math.max(96, Math.min(150, layout.height * 0.22));
    const hitLineY = layout.height - keyboardHeight;
    if (y < hitLineY) return null;

    const blackH = keyboardHeight * 0.61;
    // Check black keys first since they overlap white keys
    if (y <= hitLineY + blackH) {
      for (const k of layout.keys.values()) {
        if (k.isBlack && x >= k.x && x <= k.x + k.width) {
          return k.midi;
        }
      }
    }
    for (const k of layout.keys.values()) {
      if (!k.isBlack && x >= k.x && x <= k.x + k.width) {
        return k.midi;
      }
    }
    return null;
  };

  const handlePointerDown = (e) => {
    const midi = findKeyAtPoint(e.clientX, e.clientY);
    if (midi !== null) {
      pointerMidiRef.current = midi;
      onPointerNoteOn?.(midi, 0.85, 'pointer');
    }
  };

  const handlePointerUp = () => {
    if (pointerMidiRef.current !== null) {
      onPointerNoteOff?.(pointerMidiRef.current, 'pointer');
      pointerMidiRef.current = null;
    }
  };

  return (
    <div ref={containerRef} className="relative h-full w-full select-none overflow-hidden">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="block h-full w-full cursor-pointer touch-none"
      />
    </div>
  );
}
