import { useEffect, useState } from "react";
import { useStore } from "./store.js";
import { TapScreen } from "./screens/TapScreen.js";
import { UpgradesScreen } from "./screens/UpgradesScreen.js";
import { ProfileScreen } from "./screens/ProfileScreen.js";
import { TopBar } from "./components/TopBar.js";
import { BottomNav, type Tab } from "./components/BottomNav.js";
import { OfflineEarningsModal } from "./components/OfflineEarningsModal.js";
import { getTelegram } from "./telegram.js";

export function App() {
  const init = useStore((s) => s.init);
  const ready = useStore((s) => s.ready);
  const error = useStore((s) => s.error);
  const flushTaps = useStore((s) => s.flushTaps);
  const tickClient = useStore((s) => s.tickClient);

  const [tab, setTab] = useState<Tab>("tap");

  useEffect(() => {
    const tg = getTelegram();
    if (tg) {
      tg.ready();
      tg.expand();
      tg.setHeaderColor("#0c0c14");
      tg.setBackgroundColor("#0c0c14");
    }
    void init();
  }, [init]);

  // Период флаша тапов на сервер.
  useEffect(() => {
    const id = setInterval(() => {
      void flushTaps();
    }, 700);
    return () => clearInterval(id);
  }, [flushTaps]);

  // Локальный «тик» для плавной анимации энергии и пассивного дохода.
  useEffect(() => {
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      const delta = now - last;
      last = now;
      if (delta > 0) tickClient(delta);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tickClient]);

  if (!ready) {
    return (
      <div className="loading">
        <div className="hamster-emoji">🐹</div>
        <div className="loading-text">{error ? `Ошибка: ${error}` : "Загрузка..."}</div>
      </div>
    );
  }

  return (
    <div className="app">
      <TopBar />
      <main className="screen-host">
        {tab === "tap" && <TapScreen />}
        {tab === "mine" && <UpgradesScreen />}
        {tab === "profile" && <ProfileScreen />}
      </main>
      <BottomNav active={tab} onChange={setTab} />
      <OfflineEarningsModal />
    </div>
  );
}
