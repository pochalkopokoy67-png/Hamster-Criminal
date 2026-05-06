import { useStore } from "../store.js";
import { formatCoins, formatCompact } from "../format.js";

export function TopBar() {
  const balance = useStore((s) => s.optimisticBalance);
  const state = useStore((s) => s.state);
  const user = useStore((s) => s.user);

  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="user">
          <div className="avatar">
            {user?.photoUrl ? (
              <img src={user.photoUrl} alt="" />
            ) : (
              <span>{(user?.firstName?.[0] ?? "?").toUpperCase()}</span>
            )}
          </div>
          <div className="user-meta">
            <div className="user-name">{user?.firstName ?? "Hamster"}</div>
            <div className="user-sub">/h: {formatCompact(state?.profitPerHour ?? 0)}</div>
          </div>
        </div>
      </div>
      <div className="balance">
        <span className="coin">🪙</span>
        <span className="balance-num">{formatCoins(balance)}</span>
      </div>
    </header>
  );
}
