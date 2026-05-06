import { useStore } from "../store.js";

export function EnergyBar() {
  const energy = useStore((s) => s.optimisticEnergy);
  const max = useStore((s) => s.state?.maxEnergy ?? 0);
  const pct = max > 0 ? Math.max(0, Math.min(100, (energy / max) * 100)) : 0;
  return (
    <div className="energy">
      <div className="energy-row">
        <span className="energy-icon">⚡</span>
        <span className="energy-num">
          {Math.floor(energy)} / {max}
        </span>
      </div>
      <div className="energy-track">
        <div className="energy-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
