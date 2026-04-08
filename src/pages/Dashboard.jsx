import { useState, useEffect, useMemo } from "react";
import { load, INITIAL_DEFICIT, MONTHLY_BUDGET } from "../store/data";

const fmt = (n) => (n >= 0 ? "+" : "") + n.toLocaleString() + "원";
const fmtM = (n) => {
  const s = n < 0 ? "-" : "+";
  const a = Math.abs(n);
  return a >= 10000 ? `${s}${(a / 10000).toFixed(1)}만` : fmt(n);
};

export default function Dashboard() {
  const [sessions, setSessions] = useState([]);
  const [hands, setHands] = useState([]);

  useEffect(() => {
    setSessions(load("sessions"));
    setHands(load("hands"));
  }, []);

  const stats = useMemo(() => {
    const totalBuyin = sessions.reduce((a, s) => a + (s.buyin || 0), 0);
    const totalPrize = sessions.reduce((a, s) => a + (s.prize || 0), 0);
    const pnl = totalPrize - totalBuyin;
    const wins = sessions.filter(s => s.prize > 0).length;
    const itm = sessions.length ? ((wins / sessions.length) * 100).toFixed(0) : 0;
    const roi = totalBuyin ? ((pnl / totalBuyin) * 100).toFixed(1) : 0;
    const cum = INITIAL_DEFICIT + pnl;
    const thisMonth = new Date().toISOString().slice(0, 7);
    const monthBuyin = sessions.filter(s => s.date?.startsWith(thisMonth)).reduce((a, s) => a + s.buyin, 0);
    const mistakes = hands.filter(h => h.isMistake).length;
    const mistakeRate = hands.length ? ((mistakes / hands.length) * 100).toFixed(0) : 0;
    return { totalBuyin, pnl, wins, itm, roi, cum, monthBuyin, mistakes, mistakeRate, totalHands: hands.length };
  }, [sessions, hands]);

  const budgetPct = Math.min((stats.monthBuyin / MONTHLY_BUDGET) * 100, 100);
  const recoverPct = Math.min(((stats.pnl) / Math.abs(INITIAL_DEFICIT)) * 100, 100);

  return (
    <div className="page">
      <div className="page-header">
        <span className="logo-text">♠ HOLDEM MGR</span>
        <span className="logo-sub">Amy's Tracker</span>
      </div>

      {/* Cumulative */}
      <div className="card card-glow">
        <div className="card-row">
          <span className="label-sm">누적 손익 (기존 -1,014만 포함)</span>
          <span className={`val-lg ${stats.cum >= 0 ? "green" : "red"}`}>{fmt(stats.cum)}</span>
        </div>
        <div className="progress-bg">
          <div className="progress-fill" style={{
            width: `${Math.max(recoverPct, 0)}%`,
            background: stats.cum >= 0 ? "#4ade80" : "#f59e0b"
          }} />
        </div>
        <div className="label-xs mt4">
          회복률 {Math.max(recoverPct, 0).toFixed(1)}% · 트래커 순손익 {fmtM(stats.pnl)}
        </div>
      </div>

      {/* Budget */}
      <div className="card">
        <div className="card-row">
          <span className="label-sm">이번달 예산</span>
          <span className={`val-sm ${MONTHLY_BUDGET - stats.monthBuyin >= 0 ? "green" : "red"}`}>
            잔여 {(MONTHLY_BUDGET - stats.monthBuyin).toLocaleString()}원
          </span>
        </div>
        <div className="progress-bg">
          <div className="progress-fill" style={{
            width: `${budgetPct}%`,
            background: budgetPct >= 100 ? "#ef4444" : budgetPct > 70 ? "#f59e0b" : "#4ade80"
          }} />
        </div>
        <div className="label-xs mt4">
          사용 {stats.monthBuyin.toLocaleString()}원 / 목표 {MONTHLY_BUDGET.toLocaleString()}원
        </div>
      </div>

      {/* Stats grid */}
      <div className="stat-grid">
        {[
          { label: "총 세션", val: sessions.length + "회" },
          { label: "ITM%", val: stats.itm + "%" },
          { label: "ROI", val: stats.roi + "%", color: parseFloat(stats.roi) >= 0 ? "green" : "red" },
          { label: "핸드 기록", val: stats.totalHands + "개" },
          { label: "실수 핸드", val: stats.mistakes + "개", color: "red" },
          { label: "실수율", val: stats.mistakeRate + "%", color: parseInt(stats.mistakeRate) > 30 ? "red" : "yellow" },
        ].map(({ label, val, color }) => (
          <div key={label} className="stat-box">
            <div className="label-xs">{label}</div>
            <div className={`stat-val ${color || ""}`}>{val}</div>
          </div>
        ))}
      </div>

      {/* Recent sessions */}
      {sessions.length > 0 && (
        <div className="card">
          <div className="section-title">최근 세션</div>
          {sessions.slice(0, 3).map(s => (
            <div key={s.id} className="row-item">
              <div>
                <div className="label-sm">{s.date} · {s.venue}</div>
                <div className="label-xs">바이인 {s.buyin?.toLocaleString()}원</div>
              </div>
              <div className={`val-sm ${s.pnl >= 0 ? "green" : "red"}`}>{fmt(s.pnl)}</div>
            </div>
          ))}
        </div>
      )}

      {/* Mistake patterns */}
      {hands.filter(h => h.isMistake).length > 0 && (
        <div className="card">
          <div className="section-title">⚠️ 자주 하는 실수</div>
          {(() => {
            const tagCount = {};
            hands.filter(h => h.isMistake).forEach(h => {
              (h.mistakeTags || []).forEach(t => { tagCount[t] = (tagCount[t] || 0) + 1; });
            });
            return Object.entries(tagCount).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([tag, cnt]) => (
              <div key={tag} className="row-item">
                <span className="label-sm">{tag}</span>
                <span className="tag-red">{cnt}회</span>
              </div>
            ));
          })()}
        </div>
      )}
    </div>
  );
}
