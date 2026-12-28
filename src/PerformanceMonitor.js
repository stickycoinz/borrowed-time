export class PerformanceMonitor {
  constructor(renderer) {
    this.renderer = renderer;
    this.samples = [];
    this.maxSamples = 60;
    this.fps = 60;
    this.frameMs = 16.6;
    this.drawCalls = 0;
    this.triangles = 0;
    this.activeChunks = 0;
    this.visibleNpcs = 0;
    this.totalNpcs = 0;
    this.visible = false;
  }

  record(dt, activeChunks, visibleNpcs, totalNpcs) {
    const ms = Math.max(0.1, dt * 1000);
    this.samples.push(ms);
    if (this.samples.length > this.maxSamples) this.samples.shift();

    let sum = 0;
    for (const s of this.samples) sum += s;
    this.frameMs = sum / this.samples.length;
    this.fps = 1000 / Math.max(0.1, this.frameMs);

    const info = this.renderer.info.render;
    this.drawCalls = info.calls;
    this.triangles = info.triangles;
    this.activeChunks = activeChunks;
    this.visibleNpcs = visibleNpcs;
    this.totalNpcs = totalNpcs;
  }

  snapshot() {
    const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / (1024 * 1024)) : null;
    return {
      fps: Number(this.fps.toFixed(1)),
      frameMs: Number(this.frameMs.toFixed(2)),
      drawCalls: this.drawCalls,
      triangles: this.triangles,
      activeChunks: this.activeChunks,
      visibleNpcs: this.visibleNpcs,
      totalNpcs: this.totalNpcs,
      jsHeapMB: mem,
    };
  }
}
