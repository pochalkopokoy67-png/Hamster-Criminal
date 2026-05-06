export type Tab = "tap" | "mine" | "profile";

const tabs: { id: Tab; label: string; emoji: string }[] = [
  { id: "tap", label: "Тапать", emoji: "🐹" },
  { id: "mine", label: "Биржа", emoji: "💼" },
  { id: "profile", label: "Профиль", emoji: "👤" },
];

export function BottomNav({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="bottomnav">
      {tabs.map((t) => (
        <button
          key={t.id}
          className={`navbtn ${active === t.id ? "navbtn-active" : ""}`}
          onClick={() => onChange(t.id)}
          type="button"
        >
          <span className="navbtn-emoji">{t.emoji}</span>
          <span className="navbtn-label">{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
