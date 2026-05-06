import { useRef, useState, type PointerEvent } from "react";
import { useStore } from "../store.js";
import { EnergyBar } from "../components/EnergyBar.js";

interface FloatNumber {
  id: number;
  x: number;
  y: number;
  amount: number;
}

let floatId = 0;

export function TapScreen() {
  const tap = useStore((s) => s.tap);
  const earnPerTap = useStore((s) => s.state?.earnPerTap ?? 1);
  const energy = useStore((s) => s.optimisticEnergy);
  const [floats, setFloats] = useState<FloatNumber[]>([]);
  const areaRef = useRef<HTMLDivElement>(null);

  const handleTap = (e: PointerEvent<HTMLDivElement>) => {
    if (energy < 1) return;
    tap();

    const rect = areaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const id = ++floatId;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setFloats((prev) => [...prev, { id, x, y, amount: earnPerTap }]);
    window.setTimeout(() => {
      setFloats((prev) => prev.filter((f) => f.id !== id));
    }, 800);
  };

  return (
    <div className="tap-screen">
      <div
        ref={areaRef}
        className="tap-area"
        onPointerDown={handleTap}
        // выключаем выделение/контекстное меню чтобы не прерывать тапы
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className={`hamster ${energy < 1 ? "hamster-tired" : ""}`}>🐹</div>
        {floats.map((f) => (
          <span
            key={f.id}
            className="float-num"
            style={{ left: f.x, top: f.y }}
            aria-hidden
          >
            +{f.amount}
          </span>
        ))}
      </div>
      <EnergyBar />
    </div>
  );
}
