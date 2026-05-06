import { useState } from "react";
import { useStore } from "../store.js";
import { formatCoins } from "../format.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function ProfileScreen() {
  const user = useStore((s) => s.user);
  const state = useStore((s) => s.state);
  const claimDaily = useStore((s) => s.claimDaily);
  const [claimedMsg, setClaimedMsg] = useState<string | null>(null);

  if (!state || !user) return null;

  const lastDailyAt = state.lastDailyAt;
  const dailyAvailable =
    !lastDailyAt || Date.now() - lastDailyAt >= MS_PER_DAY;
  const nextDailyIn = lastDailyAt
    ? Math.max(0, MS_PER_DAY - (Date.now() - lastDailyAt))
    : 0;

  const onClaim = async () => {
    const res = await claimDaily();
    if (res) {
      setClaimedMsg(`+${formatCoins(res.reward)} 🪙 (streak ${res.streak})`);
      setTimeout(() => setClaimedMsg(null), 4000);
    }
  };

  return (
    <div className="profile">
      <div className="profile-card">
        <div className="profile-row">
          <div className="profile-label">Имя</div>
          <div className="profile-value">
            {user.firstName} {user.lastName ?? ""}
          </div>
        </div>
        {user.username && (
          <div className="profile-row">
            <div className="profile-label">Username</div>
            <div className="profile-value">@{user.username}</div>
          </div>
        )}
        <div className="profile-row">
          <div className="profile-label">Доход в час</div>
          <div className="profile-value">{formatCoins(state.profitPerHour)} 🪙</div>
        </div>
        <div className="profile-row">
          <div className="profile-label">Streak</div>
          <div className="profile-value">{state.dailyStreak}</div>
        </div>
      </div>

      <div className="daily-card">
        <div className="daily-title">Ежедневный бонус</div>
        <div className="daily-sub">
          Заходи каждый день — растёт streak и награда.
        </div>
        <button
          type="button"
          className="primary-btn"
          onClick={() => void onClaim()}
          disabled={!dailyAvailable}
        >
          {dailyAvailable ? "Забрать" : `Через ${formatHms(nextDailyIn)}`}
        </button>
        {claimedMsg && <div className="daily-success">{claimedMsg}</div>}
      </div>
    </div>
  );
}

function formatHms(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}ч ${m}м`;
  return `${m}м ${s}с`;
}
