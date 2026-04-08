import { useState, useMemo, useEffect } from "react";

const INITIAL_DEFICIT = -10144500;
const MONTHLY_BUDGET = 500000;

const formatFull = (n) =>
  (n >= 0 ? "+" : "") + n.toLocaleString() + "원";

const formatKRW = (n) => {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : n > 0 ? "+" : "";
  if (abs >= 10000) return `${sign}${(abs / 10000).toFixed(1)}만`;
  return (n >= 0 ? "+" : "") + n.toLocaleString();
};

const SESSION_VENUES = ["파이널나인", "러너펍", "기타 토너먼트", "온라인"];

export default function App() {
  const [sessions, setSessions] = useState(() => {
    try {
      const saved = localStorage.getItem("holdem-sessions");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    venue: "파이널나인",
    buyin: "",
    prize: "",
    note: "",
  });

  const [tab, setTab] = useState("add");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    localStorage.setItem("holdem-sessions", JSON.stringify(sessions));
  }, [sessions]);

  const addSession = () => {
    if (!form.buyin) return;
    const buyin = parseInt(form.buyin) || 0;
    const prize = parseInt(form.prize) || 0;
    const newSession = {
      id: Date.now(),
      date: form.date,
      venue: form.venue,
      buyin,
      prize,
      pnl: prize - buyin,
      note: form.note,
    };
    setSessions((prev) => [newSession, ...prev]);
    setForm((f) => ({ ...f, buyin: "", prize: "", note: "" }));
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const deleteSession = (id) =>
    setSessions((prev) => prev.filter((s) => s.id !== id));

  const stats = useMemo(() => {
    const totalBuyin = sessions.reduce((a, s) => a + s.buyin, 0);
    const totalPrize = sessions.reduce((a, s) => a + s.prize, 0);
    const totalPnl = totalPrize - totalBuyin;
    const wins = sessions.filter((s) => s.pnl > 0).length;
    const itm = sessions.length ? ((wins / sessions.length) * 100).toFixed(0) : 0;
    const cumulativeDeficit = INITIAL_DEFICIT + totalPnl;
    const roi = totalBuyin ? ((totalPnl / totalBuyin) * 100).toFixed(1) : 0;
    return { totalBuyin, totalPrize, totalPnl, wins, itm, cumulativeDeficit, roi };
  }, [sessions]);

  const thisMonthBuyin = useMemo(() => {
    const thisMonth = new Date().toISOString().slice(0, 7);
    return sessions
      .filter((s) => s.date.startsWith(thisMonth))
      .reduce((a, s) => a + s.buyin, 0);
  }, [sessions]);

  const monthlyStats = useMemo(() => {
    const map = {};
    sessions.forEach((s) => {
      const key = s.date.slice(0, 7);
      if (!map[key]) map[key] = { buyin: 0, prize: 0, count: 0 };
      map[key].buyin += s.buyin;
      map[key].prize += s.prize;
      map[key].count++;
    });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [sessions]);

  const budgetRemain = MONTHLY_BUDGET - thisMonthBuyin;
  const budgetPct = Math.min((thisMonthBuyin / MONTHLY_BUDGET) * 100, 100);

  return (
    <div style={s.root}>
      {/* Header */}
      <div style={s.header}>
        <div style={s.headerRow}>
          <span style={s.logo}>🃏 HOLDEM TRACKER</span>
          <span style={s.logoSub}>by Amy</span>
        </div>

        {/* Deficit */}
        <div style={s.deficitCard}>
          <div style={s.deficitTop}>
            <span style={s.deficitLabel}>누적 손익 (기존 -1,014만 포함)</span>
            <span style={{
              ...s.deficitValue,
              color: stats.cumulativeDeficit >= 0 ? "#4ade80" : "#fb7185"
            }}>
              {formatFull(stats.cumulativeDeficit)}
            </span>
          </div>
          <div style={s.progressBg}>
            <div style={{
              ...s.progressFill,
              width: `${Math.min(((INITIAL_DEFICIT + stats.totalPnl - INITIAL_DEFICIT) / Math.abs(INITIAL_DEFICIT)) * 100 + 100, 100)}%`,
              background: stats.cumulativeDeficit >= 0 ? "#4ade80" : "#f59e0b",
            }} />
          </div>
          <div style={s.deficitSub}>
            회복률 {(((stats.totalPnl) / Math.abs(INITIAL_DEFICIT)) * 100).toFixed(1)}% · 
            트래커 기준 순손익 {formatKRW(stats.totalPnl)}원
          </div>
        </div>

        {/* Budget bar */}
        <div style={s.budgetCard}>
          <div style={s.budgetRow}>
            <span style={s.budgetLabel}>이번달 예산</span>
            <span style={{ color: budgetRemain >= 0 ? "#4ade80" : "#fb7185", fontSize: 12, fontWeight: 700 }}>
              잔여 {budgetRemain.toLocaleString()}원
            </span>
          </div>
          <div style={s.progressBg}>
            <div style={{
              ...s.progressFill,
              width: `${budgetPct}%`,
              background: budgetPct >= 100 ? "#fb7185" : budgetPct > 70 ? "#f59e0b" : "#4ade80",
            }} />
          </div>
          <div style={s.budgetSub}>
            사용 {thisMonthBuyin.toLocaleString()}원 / 목표 {MONTHLY_BUDGET.toLocaleString()}원
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div style={s.statsRow}>
        {[
          { label: "세션", value: sessions.length + "회" },
          { label: "ITM%", value: stats.itm + "%" },
          { label: "ROI", value: stats.roi + "%", color: parseFloat(stats.roi) >= 0 ? "#4ade80" : "#fb7185" },
          { label: "총 바이인", value: formatKRW(stats.totalBuyin) + "원" },
        ].map((item) => (
          <div key={item.label} style={s.statBox}>
            <div style={s.statLabel}>{item.label}</div>
            <div style={{ ...s.statVal, color: item.color || "#e2e8f0" }}>{item.value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={s.tabBar}>
        {[["add", "➕ 기록"], ["history", "📋 내역"], ["stats", "📊 월별"]].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            style={{ ...s.tabBtn, ...(tab === key ? s.tabActive : {}) }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ADD */}
      {tab === "add" && (
        <div style={s.card}>
          <div style={s.cardTitle}>세션 기록</div>
          <div style={s.fields}>
            {[
              { label: "날짜", type: "date", key: "date" },
            ].map(({ label, type, key }) => (
              <div key={key} style={s.field}>
                <label style={s.fieldLabel}>{label}</label>
                <input
                  type={type}
                  value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  style={s.input}
                />
              </div>
            ))}

            <div style={s.field}>
              <label style={s.fieldLabel}>장소</label>
              <select
                value={form.venue}
                onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
                style={s.input}
              >
                {SESSION_VENUES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>

            <div style={s.field}>
              <label style={s.fieldLabel}>바이인 (원) — 리바이인 포함 총액</label>
              <input
                type="number"
                placeholder="예: 90000"
                value={form.buyin}
                onChange={(e) => setForm((f) => ({ ...f, buyin: e.target.value }))}
                style={s.input}
              />
            </div>

            <div style={s.field}>
              <label style={s.fieldLabel}>상금 (원) — 탈락시 0</label>
              <input
                type="number"
                placeholder="예: 150000"
                value={form.prize}
                onChange={(e) => setForm((f) => ({ ...f, prize: e.target.value }))}
                style={s.input}
              />
            </div>

            <div style={s.field}>
              <label style={s.fieldLabel}>메모 (선택)</label>
              <input
                type="text"
                placeholder="핸드 메모, 느낀점..."
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                style={s.input}
              />
            </div>
          </div>

          {form.buyin && (
            <div style={s.preview}>
              <span style={{ color: "#94a3b8" }}>이번 세션 결과 예상: </span>
              <span style={{
                fontWeight: 700,
                color: (parseInt(form.prize) || 0) - (parseInt(form.buyin) || 0) >= 0 ? "#4ade80" : "#fb7185"
              }}>
                {formatFull((parseInt(form.prize) || 0) - (parseInt(form.buyin) || 0))}
              </span>
            </div>
          )}

          <button onClick={addSession} style={s.saveBtn}>
            {saved ? "✓ 저장됨!" : "저장하기"}
          </button>
        </div>
      )}

      {/* HISTORY */}
      {tab === "history" && (
        <div style={s.card}>
          <div style={s.cardTitle}>전체 내역 ({sessions.length}건)</div>
          {sessions.length === 0 ? (
            <div style={s.empty}>아직 기록된 세션이 없어요 🎴<br />첫 세션을 기록해보세요!</div>
          ) : (
            sessions.map((session) => (
              <div key={session.id} style={s.sessionRow}>
                <div>
                  <div style={s.sessionDate}>{session.date} · {session.venue}</div>
                  <div style={s.sessionAmounts}>
                    바이인 {session.buyin.toLocaleString()}원
                    {session.prize > 0 && ` · 상금 ${session.prize.toLocaleString()}원`}
                  </div>
                  {session.note && <div style={s.sessionNote}>{session.note}</div>}
                </div>
                <div style={s.sessionRight}>
                  <div style={{
                    ...s.sessionPnl,
                    color: session.pnl >= 0 ? "#4ade80" : "#fb7185"
                  }}>
                    {formatFull(session.pnl)}
                  </div>
                  <button onClick={() => deleteSession(session.id)} style={s.delBtn}>삭제</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* MONTHLY */}
      {tab === "stats" && (
        <div style={s.card}>
          <div style={s.cardTitle}>월별 통계</div>
          {monthlyStats.length === 0 ? (
            <div style={s.empty}>세션을 기록하면 월별 통계가 보여요.</div>
          ) : (
            monthlyStats.map(([month, data]) => {
              const pnl = data.prize - data.buyin;
              const roi = data.buyin ? ((pnl / data.buyin) * 100).toFixed(0) : 0;
              return (
                <div key={month} style={s.monthRow}>
                  <div>
                    <div style={s.monthLabel}>{month}</div>
                    <div style={s.monthSub}>{data.count}세션 · ROI {roi}%</div>
                    <div style={s.monthSub}>바이인 {data.buyin.toLocaleString()}원</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: pnl >= 0 ? "#4ade80" : "#fb7185", fontWeight: 700, fontSize: 16 }}>
                      {formatFull(pnl)}
                    </div>
                    {data.prize > 0 && (
                      <div style={s.monthSub}>상금 {data.prize.toLocaleString()}원</div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

const s = {
  root: {
    background: "#0a0d14",
    minHeight: "100vh",
    color: "#e2e8f0",
    fontFamily: "'DM Mono', 'SF Mono', 'Fira Code', monospace",
    maxWidth: 480,
    margin: "0 auto",
    paddingBottom: 60,
  },
  header: {
    padding: "20px 16px 12px",
    background: "linear-gradient(180deg, #111827 0%, #0a0d14 100%)",
    borderBottom: "1px solid #1e293b",
  },
  headerRow: {
    display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14,
  },
  logo: { fontSize: 13, fontWeight: 700, color: "#f59e0b", letterSpacing: 2 },
  logoSub: { fontSize: 10, color: "#475569", letterSpacing: 1 },
  deficitCard: {
    background: "#111827", borderRadius: 10, padding: "12px 14px",
    border: "1px solid #1e293b", marginBottom: 8,
  },
  deficitTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  deficitLabel: { fontSize: 10, color: "#64748b", letterSpacing: 0.5 },
  deficitValue: { fontSize: 18, fontWeight: 700 },
  deficitSub: { fontSize: 10, color: "#475569", marginTop: 6 },
  progressBg: { height: 4, background: "#1e293b", borderRadius: 99, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 99, transition: "width 0.5s ease" },
  budgetCard: {
    background: "#111827", borderRadius: 10, padding: "10px 14px",
    border: "1px solid #1e293b",
  },
  budgetRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  budgetLabel: { fontSize: 10, color: "#64748b" },
  budgetSub: { fontSize: 10, color: "#475569", marginTop: 4 },
  statsRow: {
    display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr",
    borderBottom: "1px solid #1e293b",
  },
  statBox: { padding: "10px 6px", textAlign: "center", borderRight: "1px solid #1e293b" },
  statLabel: { fontSize: 9, color: "#64748b", letterSpacing: 0.5, marginBottom: 4 },
  statVal: { fontSize: 12, fontWeight: 700 },
  tabBar: {
    display: "flex", borderBottom: "1px solid #1e293b",
  },
  tabBtn: {
    flex: 1, padding: "11px 0", background: "none", border: "none",
    borderBottom: "2px solid transparent", color: "#475569",
    fontSize: 11, cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s",
  },
  tabActive: { color: "#f59e0b", borderBottom: "2px solid #f59e0b" },
  card: {
    margin: 14, background: "#111827", borderRadius: 12,
    border: "1px solid #1e293b", padding: "16px 14px",
  },
  cardTitle: { fontSize: 10, letterSpacing: 2, color: "#475569", marginBottom: 16, textTransform: "uppercase" },
  fields: { display: "flex", flexDirection: "column", gap: 10 },
  field: { display: "flex", flexDirection: "column", gap: 4 },
  fieldLabel: { fontSize: 10, color: "#94a3b8", letterSpacing: 0.5 },
  input: {
    background: "#0a0d14", border: "1px solid #1e293b", borderRadius: 8,
    padding: "10px 12px", color: "#e2e8f0", fontSize: 14,
    fontFamily: "inherit", outline: "none", width: "100%", boxSizing: "border-box",
  },
  preview: {
    marginTop: 10, padding: "10px 12px", background: "#0a0d14",
    borderRadius: 8, fontSize: 13,
  },
  saveBtn: {
    width: "100%", marginTop: 14, padding: 14,
    background: "linear-gradient(135deg, #f59e0b, #d97706)",
    border: "none", borderRadius: 10, color: "#0a0d14",
    fontSize: 14, fontWeight: 700, cursor: "pointer",
    fontFamily: "inherit", letterSpacing: 1, transition: "opacity 0.2s",
  },
  sessionRow: {
    display: "flex", justifyContent: "space-between", alignItems: "flex-start",
    padding: "12px 0", borderBottom: "1px solid #1e293b",
  },
  sessionDate: { fontSize: 11, color: "#64748b", marginBottom: 3 },
  sessionAmounts: { fontSize: 13, color: "#cbd5e1" },
  sessionNote: { fontSize: 11, color: "#475569", marginTop: 3 },
  sessionRight: { textAlign: "right", flexShrink: 0, marginLeft: 12 },
  sessionPnl: { fontSize: 15, fontWeight: 700 },
  delBtn: {
    background: "none", border: "none", color: "#334155",
    cursor: "pointer", fontSize: 10, padding: "4px 0", marginTop: 4,
    fontFamily: "inherit",
  },
  empty: { textAlign: "center", color: "#334155", fontSize: 13, padding: "30px 0", lineHeight: 2 },
  monthRow: {
    display: "flex", justifyContent: "space-between", alignItems: "flex-start",
    padding: "12px 0", borderBottom: "1px solid #1e293b",
  },
  monthLabel: { fontSize: 14, fontWeight: 700, color: "#e2e8f0", marginBottom: 3 },
  monthSub: { fontSize: 11, color: "#64748b", marginTop: 2 },
};
