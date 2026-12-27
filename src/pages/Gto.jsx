import { useState } from "react";
import RangeGrid from "../components/RangeGrid";
import { load, save } from "../store/data";
import {
  SPOTS, actionLabel, answerFor, answerLabel, comboCount, pickQuestion, spotShares, spotTitle,
} from "../gto/ranges";

const TYPES = [["rfi", "오픈"], ["vsOpen", "오픈에 대응"]];

const Chips = ({ items, value, onChange }) => (
  <div className="filter-row" style={{ padding: "0 0 10px" }}>
    {items.map(([k, label]) => (
      <button key={k} className={value === k ? "filter-active" : "filter-btn"} onClick={() => onChange(k)}>
        {label}
      </button>
    ))}
  </div>
);

function Legend({ spot }) {
  const shares = spotShares(spot);
  return (
    <div className="legend">
      {spot.actions.map(a => (
        <span key={a} className="legend-item">
          <i style={{ background: `var(--act-${a})` }} />
          {actionLabel(spot, a)} {shares[a].toFixed(0)}%
        </span>
      ))}
    </div>
  );
}

function Chart() {
  const [type, setType] = useState("rfi");
  const [spotId, setSpotId] = useState("rfi:UTG");
  const [hand, setHand] = useState(null);
  const spots = SPOTS.filter(s => s.type === type);
  const spot = SPOTS.find(s => s.id === spotId);

  const changeType = (t) => {
    setType(t);
    setSpotId(SPOTS.find(s => s.type === t).id);
  };

  return (
    <>
      <div className="card">
        <Chips items={TYPES} value={type} onChange={changeType} />
        <Chips
          items={spots.map(s => [s.id, type === "rfi" ? s.hero : `${s.hero} vs ${s.villain}`])}
          value={spotId}
          onChange={setSpotId}
        />
        <Legend spot={spot} />
        <RangeGrid spot={spot} selected={hand} onSelect={setHand} />
        <div className="preview-box">
          {hand
            ? <><strong style={{ color: "var(--accent)" }}>{hand}</strong> · {answerLabel(spot, hand)} · {comboCount(hand)}콤보</>
            : "핸드를 누르면 액션을 보여줘요"}
        </div>
      </div>
      <div className="card label-xs" style={{ lineHeight: 1.7 }}>
        기준: 8인 토너먼트, 앤티 있음, 약 40BB, 칩EV (ICM 미반영).
        솔버 결과가 아니라 일반적인 GTO 경향을 단순화한 근사치예요.
        두 색으로 나뉜 칸은 두 액션 모두 가능한 경계 핸드예요.
        표 오른쪽 위는 수딧(s), 왼쪽 아래는 오프수딧(o)이에요.
      </div>
    </>
  );
}

const spotsFor = (type) => SPOTS.filter(s => type === "all" || s.type === type);

function Quiz() {
  const [type, setType] = useState("all");
  const [question, setQuestion] = useState(() => pickQuestion(SPOTS));
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  // { "spotId|hand": { right, total, last } }
  const [log, setLog] = useState(() => load("quiz", {}));

  const { spot, hand } = question;
  const correct = picked && answerFor(spot, hand).includes(picked);

  const next = (t = type) => {
    setQuestion(pickQuestion(spotsFor(t)));
    setPicked(null);
  };

  const answer = (action) => {
    if (picked) return;
    const ok = answerFor(spot, hand).includes(action) ? 1 : 0;
    const key = `${spot.id}|${hand}`;
    const prev = log[key] || { right: 0, total: 0 };
    const updated = {
      ...log,
      [key]: { right: prev.right + ok, total: prev.total + 1, last: Date.now() },
    };
    setPicked(action);
    setScore(s => ({ right: s.right + ok, total: s.total + 1 }));
    setLog(updated);
    save("quiz", updated);
  };

  const all = Object.values(log).reduce(
    (a, x) => ({ right: a.right + x.right, total: a.total + x.total }), { right: 0, total: 0 });
  const pct = (s) => (s.total ? `${Math.round((s.right / s.total) * 100)}%` : "–");

  return (
    <>
      <div className="stat-grid">
        <div className="stat-box"><div className="label-xs">이번 퀴즈</div><div className="stat-val">{score.right} / {score.total}</div></div>
        <div className="stat-box"><div className="label-xs">누적 정답률</div><div className="stat-val">{pct(all)}</div></div>
        <div className="stat-box"><div className="label-xs">누적 문제</div><div className="stat-val">{all.total}개</div></div>
      </div>

      <div className="card card-glow">
        <Chips
          items={[["all", "전체"], ...TYPES]}
          value={type}
          onChange={(t) => { setType(t); next(t); }}
        />
        <div style={{ textAlign: "center" }}>
          <div className="label-sm">
            {spot.type === "rfi"
              ? <>내 포지션 <strong>{spot.hero}</strong> · 앞 전원 폴드</>
              : <>내 포지션 <strong>{spot.hero}</strong> · <strong>{spot.villain}</strong>가 오픈</>}
          </div>
          <div className="quiz-hand">{hand}</div>
          <div className="label-xs">
            약 40BB · {hand.length === 2 ? "포켓 페어" : hand[2] === "s" ? "수딧" : "오프수딧"}
          </div>
        </div>
        <div className="field-row" style={{ marginTop: 14 }}>
          {spot.actions.map(a => (
            <button
              key={a}
              className={`quiz-btn ${picked === a ? "quiz-picked" : ""}`}
              style={{ borderColor: `var(--act-${a}-line)` }}
              disabled={!!picked}
              onClick={() => answer(a)}
            >
              {actionLabel(spot, a)}
            </button>
          ))}
        </div>
        {picked && (
          <div style={{ marginTop: 12 }} aria-live="polite">
            <div className={`gto-box ${correct ? "gto-ok" : "gto-warn"}`}>
              {correct ? "✅ 정답" : "❌ 오답"} · {hand}: {answerLabel(spot, hand)}
            </div>
            <button className="btn-primary" style={{ marginTop: 10 }} onClick={() => next()}>다음 문제</button>
          </div>
        )}
      </div>

      {picked && (
        <div className="card">
          <div className="section-title">{spotTitle(spot)} 차트</div>
          <Legend spot={spot} />
          <RangeGrid spot={spot} selected={hand} />
        </div>
      )}
    </>
  );
}

export default function Gto() {
  const [tab, setTab] = useState("chart");
  return (
    <div className="page">
      <div className="page-header">
        <span className="section-title" style={{ margin: 0 }}>GTO</span>
        <div style={{ display: "flex", gap: 6 }}>
          {[["chart", "차트"], ["quiz", "퀴즈"]].map(([k, l]) => (
            <button key={k} className={tab === k ? "filter-active" : "filter-btn"} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
      </div>
      {tab === "chart" ? <Chart /> : <Quiz />}
    </div>
  );
}
