import { useMemo, useState } from "react";
import { useStore } from "../store.js";
import { formatCompact } from "../format.js";
import type { UpgradeView } from "../types.js";

const CATEGORIES: { id: UpgradeView["category"]; label: string }[] = [
  { id: "crime", label: "Дела" },
  { id: "tools", label: "Инструменты" },
  { id: "crew", label: "Команда" },
  { id: "lifestyle", label: "Активы" },
];

export function UpgradesScreen() {
  const upgrades = useStore((s) => s.upgrades);
  const balance = useStore((s) => s.optimisticBalance);
  const buy = useStore((s) => s.buyUpgrade);
  const [cat, setCat] = useState<UpgradeView["category"]>("crime");

  const filtered = useMemo(() => upgrades.filter((u) => u.category === cat), [upgrades, cat]);

  return (
    <div className="upgrades">
      <div className="cat-tabs">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`cat-tab ${cat === c.id ? "cat-tab-active" : ""}`}
            onClick={() => setCat(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div className="cards">
        {filtered.map((u) => {
          const canBuy = balance >= u.nextCost;
          return (
            <div key={u.id} className={`card ${canBuy ? "" : "card-locked"}`}>
              <div className="card-emoji">{u.emoji}</div>
              <div className="card-body">
                <div className="card-name">{u.name}</div>
                <div className="card-desc">{u.description}</div>
                <div className="card-stats">
                  <span>уровень {u.level}</span>
                  <span>+{formatCompact(u.nextProfitDelta)}/h</span>
                </div>
              </div>
              <button
                type="button"
                className="card-buy"
                onClick={() => void buy(u.id)}
                disabled={!canBuy}
              >
                🪙 {formatCompact(u.nextCost)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
