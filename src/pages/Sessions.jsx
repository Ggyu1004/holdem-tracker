import { useState, useEffect, useMemo } from "react";
import { load, save, MONTHLY_BUDGET } from "../store/data";

const fmt = (n) => (n >= 0 ? "+" : "") + n.toLocaleString() + "원";
const VENUES = ["파이널나인", "러너펍", "기타 토너먼트", "온라인"];

const BLANK = {
  date: new Date().toISOString().slice(0, 10),
  venue: "파이널나인",
  buyin: "",
  prize: "",
  note: "",
};

export default function Sessions() {
  const [sessions, setSessions] = useState([]);
  const [form, setForm] = useState(BLANK);
  const [view, setView] = useState("list"); // list | add | bulk
  const [bulkText, setBulkText] = useState("");
  const [bulkPreview, setBulkPreview] = useState([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => { setSessions(load("sessions")); }, []);

  const persist = (data) => { setSessions(data); save("sessions", data); };

  const addSession = () => {
    if (!form.buyin) return;
    const buyin = parseInt(form.buyin) || 0;
    const prize = parseInt(form.prize) || 0;
    const s = { id: Date.now(), ...form, buyin, prize, pnl: prize - buyin };
    persist([s, ...sessions]);
    setForm(BLANK);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
    setView("list");
  };

  const del = (id) => persist(sessions.filter(s => s.id !== id));

  // Bulk parse: 날짜|장소|바이인|상금|메모 (한 줄씩)
  const parseBulk = (text) => {
    const lines = text.trim().split("\n").filter(l => l.trim());
    return lines.map((line, i) => {
      const parts = line.split(/[|\t,]/).map(p => p.trim());
      return {
        id: Date.now() + i,
        date: parts[0] || new Date().toISOString().slice(0, 10),
        venue: parts[1] || "파이널나인",
        buyin: parseInt(parts[2]) || 0,
        prize: parseInt(parts[3]) || 0,
        pnl: (parseInt(parts[3]) || 0) - (parseInt(parts[2]) || 0),
        note: parts[4] || "",
      };
    });
  };

  const applyBulk = () => {
    const newSessions = [...bulkPreview, ...sessions].sort((a,b)=>b.date.localeCompare(a.date));
    persist(newSessions);
    setBulkText("");
    setBulkPreview([]);
    setView("list");
  };

  const stats = useMemo(() => {
    const thisMonth = new Date().toISOString().slice(0, 7);
    const monthly = {};
    sessions.forEach(s => {
      const k = s.date?.slice(0, 7);
      if (!k) return;
      if (!monthly[k]) monthly[k] = { buyin: 0, prize: 0, count: 0 };
      monthly[k].buyin += s.buyin;
      monthly[k].prize += s.prize;
      monthly[k].count++;
    });
    return { monthly, thisMonthBuyin: monthly[thisMonth]?.buyin || 0 };
  }, [sessions]);

  return (
    <div className="page">
      <div className="page-header">
        <span className="section-title" style={{margin:0}}>세션 관리</span>
        <div style={{display:"flex",gap:8}}>
          <button className="btn-sm" onClick={() => setView(view === "bulk" ? "list" : "bulk")}>일괄입력</button>
          <button className="btn-primary-sm" onClick={() => setView(view === "add" ? "list" : "add")}>+ 추가</button>
        </div>
      </div>

      {/* Add form */}
      {view === "add" && (
        <div className="card">
          <div className="section-title">새 세션</div>
          <div className="fields">
            <div className="field">
              <label className="label-xs">날짜</label>
              <input type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} className="inp" />
            </div>
            <div className="field">
              <label className="label-xs">장소</label>
              <select value={form.venue} onChange={e=>setForm(f=>({...f,venue:e.target.value}))} className="inp">
                {VENUES.map(v=><option key={v}>{v}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="label-xs">바이인 (원) — 리바이인 포함 총액</label>
              <input type="number" placeholder="90000" value={form.buyin} onChange={e=>setForm(f=>({...f,buyin:e.target.value}))} className="inp" />
            </div>
            <div className="field">
              <label className="label-xs">상금 (원) — 탈락시 0</label>
              <input type="number" placeholder="0" value={form.prize} onChange={e=>setForm(f=>({...f,prize:e.target.value}))} className="inp" />
            </div>
            <div className="field">
              <label className="label-xs">메모</label>
              <input type="text" placeholder="느낀점, 특이사항..." value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} className="inp" />
            </div>
          </div>
          {form.buyin && (
            <div className="preview-box">
              결과: <span className={(parseInt(form.prize)||0)-(parseInt(form.buyin)||0)>=0?"green":"red"} style={{fontWeight:700}}>
                {fmt((parseInt(form.prize)||0)-(parseInt(form.buyin)||0))}
              </span>
            </div>
          )}
          <button onClick={addSession} className="btn-primary" style={{marginTop:12}}>
            {saved ? "✓ 저장됨!" : "저장하기"}
          </button>
        </div>
      )}

      {/* Bulk input */}
      {view === "bulk" && (
        <div className="card">
          <div className="section-title">일괄 입력</div>
          <div className="label-xs" style={{marginBottom:8,color:"var(--muted)"}}>
            형식: 날짜 | 장소 | 바이인 | 상금 | 메모 (한 줄에 하나씩)
          </div>
          <div className="label-xs" style={{marginBottom:8,color:"var(--accent)"}}>
            예시: 2025-11-03 | 파이널나인 | 90000 | 0 | 리바이인 3번
          </div>
          <textarea
            className="inp"
            rows={8}
            placeholder={"2025-11-03 | 파이널나인 | 90000 | 0\n2025-11-08 | 파이널나인 | 60000 | 150000 | 우승!"}
            value={bulkText}
            onChange={e => {
              setBulkText(e.target.value);
              setBulkPreview(e.target.value.trim() ? parseBulk(e.target.value) : []);
            }}
            style={{fontFamily:"monospace",fontSize:12}}
          />
          {bulkPreview.length > 0 && (
            <>
              <div className="section-title" style={{marginTop:12}}>미리보기 ({bulkPreview.length}건)</div>
              {bulkPreview.map(s => (
                <div key={s.id} className="row-item">
                  <div>
                    <div className="label-sm">{s.date} · {s.venue}</div>
                    <div className="label-xs">바이인 {s.buyin.toLocaleString()}원</div>
                  </div>
                  <div className={`val-sm ${s.pnl>=0?"green":"red"}`}>{fmt(s.pnl)}</div>
                </div>
              ))}
              <button onClick={applyBulk} className="btn-primary" style={{marginTop:12}}>
                {bulkPreview.length}건 전체 저장
              </button>
            </>
          )}
        </div>
      )}

      {/* Monthly summary */}
      {view === "list" && Object.keys(stats.monthly).length > 0 && (
        <div className="card">
          <div className="section-title">월별 요약</div>
          {Object.entries(stats.monthly).sort((a,b)=>b[0].localeCompare(a[0])).map(([month, d]) => {
            const pnl = d.prize - d.buyin;
            const roi = d.buyin ? ((pnl/d.buyin)*100).toFixed(0) : 0;
            const overBudget = d.buyin > MONTHLY_BUDGET;
            return (
              <div key={month} className="row-item">
                <div>
                  <div className="label-sm">{month} {overBudget && <span className="tag-red">예산초과</span>}</div>
                  <div className="label-xs">{d.count}세션 · ROI {roi}% · {d.buyin.toLocaleString()}원</div>
                </div>
                <div className={`val-sm ${pnl>=0?"green":"red"}`}>{fmt(pnl)}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Session list */}
      {view === "list" && (
        <div className="card">
          <div className="section-title">전체 내역 ({sessions.length}건)</div>
          {sessions.length === 0 ? (
            <div className="empty">아직 기록된 세션이 없어요<br/>+ 추가 또는 일괄입력을 눌러보세요</div>
          ) : (
            sessions.map(s => (
              <div key={s.id} className="row-item">
                <div style={{flex:1}}>
                  <div className="label-sm">{s.date} · {s.venue}</div>
                  <div className="label-xs">바이인 {s.buyin?.toLocaleString()}원{s.prize>0?` · 상금 ${s.prize.toLocaleString()}원`:""}</div>
                  {s.note && <div className="label-xs" style={{color:"var(--muted)",marginTop:2}}>{s.note}</div>}
                </div>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div className={`val-sm ${s.pnl>=0?"green":"red"}`}>{fmt(s.pnl)}</div>
                  <button onClick={()=>del(s.id)} className="del-btn">✕</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
