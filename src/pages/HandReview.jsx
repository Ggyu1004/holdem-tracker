import { useState, useEffect } from "react";
import { load, save, POSITIONS, STREETS, ACTIONS, MISTAKE_TAGS } from "../store/data";
import { checkGTO, formatHandInput, normalizeHand } from "../gto/ranges";

// 판정은 저장된 값 대신 현재 차트로 매번 다시 계산한다.
const gtoResult = (h) =>
  h.gtoCheck ? checkGTO({ ...h, action: h.streets[0]?.action }) : null;

const gtoClass = (r) =>
  r.correct === null ? "gto-neutral" : r.correct ? "gto-ok" : "gto-warn";

const showHand = (h) => normalizeHand(h.heroHand) || h.heroHand;

const BLANK_HAND = {
  date: new Date().toISOString().slice(0, 10),
  session: "",
  situation: "rfi", // rfi: 앞 전원 폴드 | vsOpen: 상대가 먼저 오픈
  heroPos: "BTN",
  heroHand: "",
  villainPos: "BB",
  villainInfo: "",
  stackBB: "",
  potSize: "",
  streets: [{ street: "프리플랍", action: "raise", amount: "", potOdds: "", note: "" }],
  result: "",
  resultAmount: "",
  isMistake: false,
  mistakeTags: [],
  gtoCheck: null,
  review: "",
};

export default function HandReview() {
  const [hands, setHands] = useState([]);
  const [view, setView] = useState("list"); // list | add | detail
  const [form, setForm] = useState(BLANK_HAND);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState("all"); // all | mistake | reviewed

  useEffect(() => { setHands(load("hands")); }, []);

  const persist = (data) => { setHands(data); save("hands", data); };

  const addStreet = () => {
    const next = STREETS[form.streets.length] || "리버";
    setForm(f => ({ ...f, streets: [...f.streets, { street: next, action: "bet", amount: "", potOdds: "", note: "" }] }));
  };

  const updateStreet = (i, field, val) => {
    setForm(f => {
      const streets = [...f.streets];
      streets[i] = { ...streets[i], [field]: val };
      return { ...f, streets };
    });
  };

  const removeStreet = (i) => {
    setForm(f => ({ ...f, streets: f.streets.filter((_, idx) => idx !== i) }));
  };

  const runGTO = () => {
    if (form.heroHand) setForm(f => ({ ...f, gtoCheck: true }));
  };

  const saveHand = () => {
    if (!form.heroHand) return;
    const hand = { id: Date.now(), ...form, heroHand: showHand(form) };
    persist([hand, ...hands]);
    setForm(BLANK_HAND);
    setView("list");
  };

  const del = (id) => { persist(hands.filter(h => h.id !== id)); setSelected(null); setView("list"); };

  const toggleMistakeTag = (tag) => {
    setForm(f => {
      const tags = f.mistakeTags.includes(tag)
        ? f.mistakeTags.filter(t => t !== tag)
        : [...f.mistakeTags, tag];
      return { ...f, mistakeTags: tags };
    });
  };

  const filtered = hands.filter(h => {
    if (filter === "mistake") return h.isMistake;
    if (filter === "reviewed") return h.review;
    return true;
  });

  if (view === "detail" && selected) {
    const h = hands.find(x => x.id === selected);
    if (!h) { setView("list"); return null; }
    const gto = gtoResult(h);
    return (
      <div className="page">
        <div className="page-header">
          <button className="btn-sm" onClick={() => setView("list")}>← 뒤로</button>
          <button className="btn-danger-sm" onClick={() => del(h.id)}>삭제</button>
        </div>
        <div className="card">
          <div className="section-title">{h.date} · {h.heroPos} vs {h.villainPos}</div>
          <div className="detail-grid">
            <div className="detail-row"><span className="label-xs">핸드</span><span className="label-sm" style={{color:"var(--accent)"}}>{showHand(h)}</span></div>
            <div className="detail-row"><span className="label-xs">스택</span><span className="label-sm">{h.stackBB} BB</span></div>
            <div className="detail-row"><span className="label-xs">팟</span><span className="label-sm">{h.potSize} BB</span></div>
            {h.villainInfo && <div className="detail-row"><span className="label-xs">상대방</span><span className="label-sm">{h.villainInfo}</span></div>}
          </div>
          {gto && (
            <div className={`gto-box ${gtoClass(gto)}`}>
              {gto.message}
            </div>
          )}
          <div className="section-title" style={{marginTop:12}}>스트리트별 액션</div>
          {h.streets.map((s, i) => (
            <div key={i} className="street-card">
              <div className="street-header">{s.street}</div>
              <div className="label-sm">액션: <strong>{s.action}</strong>{s.amount ? ` ${s.amount} BB` : ""}</div>
              {s.potOdds && <div className="label-xs">팟 오즈: {s.potOdds}%</div>}
              {s.note && <div className="label-xs" style={{color:"var(--muted)",marginTop:4}}>{s.note}</div>}
            </div>
          ))}
          <div className="detail-row" style={{marginTop:8}}>
            <span className="label-xs">결과</span>
            <span className={`label-sm ${h.result === "win" ? "green" : h.result === "loss" ? "red" : "yellow"}`}>
              {h.result === "win" ? "✅ 수익" : h.result === "loss" ? "❌ 손실" : "🤝 브레이크"}
              {h.resultAmount ? ` ${h.resultAmount} BB` : ""}
            </span>
          </div>
          {h.isMistake && (
            <div className="mistake-box">
              <div className="label-xs" style={{marginBottom:4}}>⚠️ 실수 태그</div>
              <div className="tag-row">{h.mistakeTags.map(t => <span key={t} className="tag-red">{t}</span>)}</div>
            </div>
          )}
          {h.review && (
            <div className="review-box">
              <div className="label-xs" style={{marginBottom:4}}>📝 리뷰 메모</div>
              <div className="label-sm">{h.review}</div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (view === "add") {
    const gto = gtoResult(form);
    return (
      <div className="page">
        <div className="page-header">
          <button className="btn-sm" onClick={() => setView("list")}>← 취소</button>
          <span className="section-title" style={{margin:0}}>핸드 기록</span>
        </div>

        <div className="card">
          <div className="section-title">기본 정보</div>
          <div className="fields">
            <div className="field-row">
              <div className="field" style={{flex:1}}>
                <label className="label-xs">날짜</label>
                <input type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} className="inp" />
              </div>
              <div className="field" style={{flex:1}}>
                <label className="label-xs">스택 (BB)</label>
                <input type="number" placeholder="40" value={form.stackBB} onChange={e=>setForm(f=>({...f,stackBB:e.target.value}))} className="inp" />
              </div>
            </div>
            <div className="field-row">
              <div className="field" style={{flex:1}}>
                <label className="label-xs">내 포지션</label>
                <select value={form.heroPos} onChange={e=>setForm(f=>({...f,heroPos:e.target.value}))} className="inp">
                  {POSITIONS.map(p=><option key={p}>{p}</option>)}
                </select>
              </div>
              <div className="field" style={{flex:1}}>
                <label className="label-xs">상대 포지션</label>
                <select value={form.villainPos} onChange={e=>setForm(f=>({...f,villainPos:e.target.value}))} className="inp">
                  {POSITIONS.map(p=><option key={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label className="label-xs">내 차례 전 상황</label>
              <select value={form.situation} onChange={e=>setForm(f=>({...f,situation:e.target.value}))} className="inp">
                <option value="rfi">앞 전원 폴드</option>
                <option value="vsOpen">상대가 먼저 오픈</option>
              </select>
            </div>
            <div className="field">
              <label className="label-xs">내 핸드 (예: AKs, QQ)</label>
              <input
                type="text" placeholder="AKs" value={form.heroHand}
                onChange={e=>setForm(f=>({...f,heroHand:formatHandInput(e.target.value)}))}
                className="inp" style={{fontFamily:"monospace",fontSize:18,textAlign:"center"}}
              />
            </div>
            <div className="field">
              <label className="label-xs">팟 사이즈 (BB)</label>
              <input type="number" placeholder="3" value={form.potSize} onChange={e=>setForm(f=>({...f,potSize:e.target.value}))} className="inp" />
            </div>
            <div className="field">
              <label className="label-xs">상대방 정보 (선택)</label>
              <input type="text" placeholder="루즈-어그레시브, 콜링 스테이션 등" value={form.villainInfo} onChange={e=>setForm(f=>({...f,villainInfo:e.target.value}))} className="inp" />
            </div>
          </div>
        </div>

        {/* Streets */}
        <div className="card">
          <div className="section-title">스트리트별 액션</div>
          {form.streets.map((s, i) => (
            <div key={i} className="street-card">
              <div className="street-header-row">
                <span className="street-header">{s.street}</span>
                {i > 0 && <button onClick={()=>removeStreet(i)} className="del-btn">✕</button>}
              </div>
              <div className="field-row">
                <div className="field" style={{flex:1}}>
                  <label className="label-xs">액션</label>
                  <select value={s.action} onChange={e=>updateStreet(i,"action",e.target.value)} className="inp">
                    {ACTIONS.map(a=><option key={a}>{a}</option>)}
                  </select>
                </div>
                <div className="field" style={{flex:1}}>
                  <label className="label-xs">금액 (BB)</label>
                  <input type="number" placeholder="3" value={s.amount} onChange={e=>updateStreet(i,"amount",e.target.value)} className="inp" />
                </div>
              </div>
              <div className="field">
                <label className="label-xs">팟 오즈 (%)</label>
                <input type="number" placeholder="33" value={s.potOdds} onChange={e=>updateStreet(i,"potOdds",e.target.value)} className="inp" />
              </div>
              <div className="field">
                <label className="label-xs">메모</label>
                <input type="text" placeholder="보드 텍스처, 판단 이유..." value={s.note} onChange={e=>updateStreet(i,"note",e.target.value)} className="inp" />
              </div>
            </div>
          ))}
          {form.streets.length < 4 && (
            <button onClick={addStreet} className="btn-sm" style={{width:"100%",marginTop:8}}>+ 다음 스트리트 추가</button>
          )}
        </div>

        {/* GTO Check */}
        <div className="card">
          <div className="section-title">GTO 체크</div>
          <button onClick={runGTO} className="btn-primary" style={{marginBottom:10}}>
            프리플랍 레인지 체크
          </button>
          {gto && (
            <div className={`gto-box ${gtoClass(gto)}`}>
              {gto.message}
            </div>
          )}
          <div className="label-xs" style={{color:"var(--muted)",marginTop:6}}>
            * 8인 토너먼트 약 40BB 기준 근사 차트로 첫 프리플랍 액션만 비교해요. 상세 분석은 GTOWizard 병행 권장.
          </div>
        </div>

        {/* Result */}
        <div className="card">
          <div className="section-title">결과</div>
          <div className="field-row" style={{gap:8,marginBottom:10}}>
            {["win","loss","breakeven"].map(r => (
              <button
                key={r}
                onClick={() => setForm(f=>({...f,result:r}))}
                className={form.result===r ? "btn-result-active" : "btn-result"}
              >
                {r==="win"?"✅ 수익":r==="loss"?"❌ 손실":"🤝 브레이크"}
              </button>
            ))}
          </div>
          {form.result && (
            <div className="field">
              <label className="label-xs">금액 (BB)</label>
              <input type="number" placeholder="10" value={form.resultAmount} onChange={e=>setForm(f=>({...f,resultAmount:e.target.value}))} className="inp" />
            </div>
          )}
        </div>

        {/* Mistake */}
        <div className="card">
          <div className="section-title">실수 분석</div>
          <div className="field-row" style={{marginBottom:10}}>
            <label className="label-sm" style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer"}}>
              <input type="checkbox" checked={form.isMistake} onChange={e=>setForm(f=>({...f,isMistake:e.target.checked}))} />
              이 핸드에서 실수를 했다
            </label>
          </div>
          {form.isMistake && (
            <div className="tag-row" style={{flexWrap:"wrap",gap:6}}>
              {MISTAKE_TAGS.map(t => (
                <button
                  key={t}
                  onClick={() => toggleMistakeTag(t)}
                  className={form.mistakeTags.includes(t) ? "tag-red" : "tag-neutral"}
                  style={{cursor:"pointer",border:"none"}}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          <div className="field" style={{marginTop:10}}>
            <label className="label-xs">리뷰 메모 (나중에 추가 가능)</label>
            <textarea
              className="inp"
              rows={3}
              placeholder="무엇을 잘못했는지, 다음엔 어떻게 해야 하는지..."
              value={form.review}
              onChange={e=>setForm(f=>({...f,review:e.target.value}))}
            />
          </div>
        </div>

        <button onClick={saveHand} className="btn-primary" style={{margin:"0 16px 16px"}}>
          핸드 저장
        </button>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <span className="section-title" style={{margin:0}}>핸드 리뷰</span>
        <button className="btn-primary-sm" onClick={() => setView("add")}>+ 기록</button>
      </div>

      <div className="filter-row">
        {[["all","전체"],["mistake","실수만"],["reviewed","리뷰완료"]].map(([k,l])=>(
          <button key={k} onClick={()=>setFilter(k)} className={filter===k?"filter-active":"filter-btn"}>{l}</button>
        ))}
      </div>

      <div className="card">
        <div className="section-title">{filtered.length}개 핸드</div>
        {filtered.length === 0 ? (
          <div className="empty">핸드 기록이 없어요<br/>+ 기록 버튼으로 추가해보세요</div>
        ) : (
          filtered.map(h => {
            const gto = gtoResult(h);
            return (
            <div key={h.id} className="row-item" style={{cursor:"pointer"}} onClick={()=>{setSelected(h.id);setView("detail");}}>
              <div style={{flex:1}}>
                <div className="label-sm">
                  <span style={{color:"var(--accent)",fontFamily:"monospace",marginRight:8}}>{showHand(h)}</span>
                  {h.heroPos} vs {h.villainPos}
                  {h.isMistake && <span className="tag-red" style={{marginLeft:6}}>실수</span>}
                </div>
                <div className="label-xs">{h.date} · {h.stackBB ? `${h.stackBB}BB` : ""}</div>
                {gto && gto.correct !== null && (
                  <div className="label-xs" style={{color: gto.correct ? "#4ade80" : "#f87171",marginTop:2}}>
                    {gto.correct ? "✅ GTO OK" : "⚠️ GTO 이탈"}
                  </div>
                )}
              </div>
              <div style={{textAlign:"right"}}>
                <div className={`val-sm ${h.result==="win"?"green":h.result==="loss"?"red":"yellow"}`}>
                  {h.result==="win"?"▲":h.result==="loss"?"▼":"—"}
                  {h.resultAmount ? ` ${h.resultAmount}BB` : ""}
                </div>
                <div className="label-xs" style={{color:"var(--muted)"}}>›</div>
              </div>
            </div>
            );
          })
        )}
      </div>
    </div>
  );
}
