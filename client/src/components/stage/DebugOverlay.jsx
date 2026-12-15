import { memo, useEffect, useState } from 'react';

function toMB(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes)) return null;
  return Math.round((bytes / 1024 / 1024) * 10) / 10;
}

/**
 * Overlay diagnostik opsional (`/stage?debug=1`) untuk memantau stabilitas siaran:
 * FPS nyata (rAF), penggunaan JS heap Chrome (`performance.memory`), status socket,
 * jumlah effect/timer aktif, serta panjang antrean TTS & SFX.
 */
function DebugOverlay({ socketStatus, getMetrics }) {
  const [snapshot, setSnapshot] = useState({
    fps: 60,
    minFps: 60,
    heapUsedMB: null,
    heapTotalMB: null,
    activeEffects: 0,
    activeTimers: 0,
    spotlightQueue: 0,
    toastQueue: 0,
    walkers: 0,
    ttsQueue: 0,
    isSpeaking: false,
    activeSfx: 0,
    stateUpdates: 0,
    effectsReceived: 0,
    reconnects: 0,
  });

  useEffect(() => {
    let rafId = null;
    let frames = 0;
    let windowStart = performance.now();
    let minFps = 60;
    let warmupWindows = 0;

    const tick = (now) => {
      frames += 1;
      const elapsed = now - windowStart;
      if (elapsed >= 500) {
        const fps = Math.round((frames * 1000) / elapsed);
        warmupWindows += 1;
        if (warmupWindows > 3) {
          minFps = Math.min(minFps, fps);
        } else {
          minFps = fps;
        }
        frames = 0;
        windowStart = now;

        const mem = typeof performance !== 'undefined' ? performance.memory : null;
        const extra = typeof getMetrics === 'function' ? getMetrics() : {};
        const next = {
          fps,
          minFps,
          heapUsedMB: toMB(mem?.usedJSHeapSize),
          heapTotalMB: toMB(mem?.totalJSHeapSize),
          activeEffects: extra.activeEffects ?? 0,
          activeTimers: extra.activeTimers ?? 0,
          spotlightQueue: extra.spotlightQueue ?? 0,
          toastQueue: extra.toastQueue ?? 0,
          walkers: extra.walkers ?? 0,
          ttsQueue: extra.ttsQueue ?? 0,
          isSpeaking: Boolean(extra.isSpeaking),
          activeSfx: extra.activeSfx ?? 0,
          stateUpdates: extra.stateUpdates ?? 0,
          effectsReceived: extra.effectsReceived ?? 0,
          reconnects: extra.reconnects ?? 0,
        };

        setSnapshot(next);
        if (typeof window !== 'undefined') {
          window.__STAGE_DEBUG__ = { ...next, socketStatus };
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (typeof window !== 'undefined' && window.__STAGE_DEBUG__) {
        delete window.__STAGE_DEBUG__;
      }
    };
  }, [getMetrics, socketStatus]);

  const fpsColor =
    snapshot.fps >= 45
      ? 'text-emerald-300'
      : snapshot.fps >= 30
        ? 'text-[#FAF50A]'
        : 'text-red-400';

  const statusColor =
    socketStatus === 'connected'
      ? 'text-emerald-300'
      : socketStatus === 'mock'
        ? 'text-sky-300'
        : 'text-amber-300';

  return (
    <aside
      data-stage-debug="true"
      className="pointer-events-none fixed left-3 top-3 z-[90] w-[268px] rounded-xl border border-white/25 bg-[#0A0F16]/94 p-3 font-mono text-[11px] leading-relaxed text-slate-200 shadow-2xl select-none"
    >
      <div className="mb-1.5 flex items-center justify-between border-b border-white/15 pb-1">
        <span className="font-bold tracking-wider text-[#FAF50A]">STAGE DEBUG</span>
        <span className={`font-bold uppercase ${statusColor}`}>{socketStatus}</span>
      </div>

      <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
        <span>FPS (min):</span>
        <span className={`text-right font-bold ${fpsColor}`}>
          {snapshot.fps} ({snapshot.minFps})
        </span>

        <span>JS Heap:</span>
        <span className="text-right font-bold text-white">
          {snapshot.heapUsedMB !== null
            ? `${snapshot.heapUsedMB} / ${snapshot.heapTotalMB} MB`
            : 'N/A'}
        </span>

        <span>Effect / Timer:</span>
        <span className="text-right">
          {snapshot.activeEffects} / {snapshot.activeTimers}
        </span>

        <span>Spot / Toast Q:</span>
        <span className="text-right">
          {snapshot.spotlightQueue} / {snapshot.toastQueue}
        </span>

        <span>TTS Q / SFX:</span>
        <span className="text-right">
          {snapshot.ttsQueue}
          {snapshot.isSpeaking ? '*' : ''} / {snapshot.activeSfx}
        </span>

        <span>State / Effect:</span>
        <span className="text-right">
          {snapshot.stateUpdates} / {snapshot.effectsReceived}
        </span>

        <span>Reconnect:</span>
        <span className="text-right">{snapshot.reconnects}</span>
      </div>
    </aside>
  );
}

export default memo(DebugOverlay);
