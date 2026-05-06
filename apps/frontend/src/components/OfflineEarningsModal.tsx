import { useStore } from "../store.js";
import { formatCoins } from "../format.js";

export function OfflineEarningsModal() {
  const offline = useStore((s) => s.offlinePopupCoins);
  const dismiss = useStore((s) => s.dismissOfflinePopup);

  if (offline === null || offline <= 0) return null;
  return (
    <div className="modal-backdrop" onClick={dismiss}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-emoji">💰</div>
        <h2>С возвращением!</h2>
        <p>Пока тебя не было, команда заработала:</p>
        <div className="modal-amount">+ {formatCoins(offline)}</div>
        <button type="button" className="primary-btn" onClick={dismiss}>
          Забрать
        </button>
      </div>
    </div>
  );
}
