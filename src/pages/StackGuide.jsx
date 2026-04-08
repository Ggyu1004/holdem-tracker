import { useState } from "react";
import { getStackStrategy, STACK_STRATEGY, GTO_RANGES } from "../store/data";

export default function StackGuide() {
  const [bb, setBB] = useState("");
  const [showRanges, setShowRanges] = useState(null);

  const strategy = bb ? getStackStrategy(parseInt(bb)) : null;

  return (
    <div className="page">
      <div className="page-header">
        <span className="section-title" style={{margin:0}}>스택 & 레인지 가이드</span>
      </div>

      {/* Stack calculator */}
      <div className="card card-glow">
        <div className="section-title">현재 스택 입력</div>
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <input
            type="number"
            className="inp"
            placeholder="BB 수 입력 (예: 25)"
            value={bb}
            onChange={e=>setBB(e.target.value)}
            style={{flex:1,fontSize:20,textAlign:"center"}}
          />
          <span className="label-sm">BB</span>
        </div>
        {strategy && (
          <div className="strategy-box" style={{borderColor: strategy.color, marginTop:12}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
              <span className="label-xs">스택 상태</span>
              <span style={{color:strategy.color,fontWeight:700,fontSize:14}}>{strategy.label}</span>
            </div>
            <div className="label-sm" style={{lineHeight:1.6}}>{strategy.push}</div>
          </div>
        )}
      </div>

      {/* Stack range table */}
      <div className="card">
        <div className="section-title">BB별 전략 요약</div>
        {STACK_STRATEGY.map(s => (
          <div key={s.label} className="row-item">
            <div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{color:s.color,fontWeight:700,fontSize:13}}>{s.label}</span>
                <span className="label-xs">{s.bb[0]}–{s.bb[1]===999?"∞":s.bb[1]} BB</span>
              </div>
              <div className="label-xs" style={{marginTop:3,lineHeight:1.5}}>{s.push}</div>
            </div>
          </div>
        ))}
      </div>

      {/* GTO Open Ranges */}
      <div className="card">
        <div className="section-title">포지션별 GTO 오픈 레인지</div>
        <div className="label-xs" style={{color:"var(--muted)",marginBottom:10}}>
          * 토너먼트 ICM 적용 기준. 탭으로 포지션 선택.
        </div>
        <div className="filter-row" style={{marginBottom:10}}>
          {Object.keys(GTO_RANGES.RFI).map(pos => (
            <button
              key={pos}
              onClick={() => setShowRanges(showRanges===pos ? null : pos)}
              className={showRanges===pos ? "filter-active" : "filter-btn"}
            >
              {pos}
            </button>
          ))}
        </div>
        {showRanges && (
          <div>
            <div className="label-xs" style={{marginBottom:6,color:"var(--accent)"}}>
              {showRanges} 오픈 레인지 ({GTO_RANGES.RFI[showRanges].length}콤보)
            </div>
            <div className="range-grid">
              {GTO_RANGES.RFI[showRanges].map(h => (
                <span key={h} className="range-hand">{h}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Push/Fold guide */}
      <div className="card">
        <div className="section-title">10BB 이하 Push/Fold 기준</div>
        {[
          { pos: "BTN/CO", hands: "22+, A2s+, A7o+, KTs+, KQo, QJs" },
          { pos: "HJ/UTG", hands: "55+, A9s+, AJo+, KQs" },
          { pos: "SB vs BB", hands: "22+, A2s+, A2o+, K8s+, KTo+, Q9s+, QTo+" },
          { pos: "BB vs SB push", hands: "22+, A2s+, A4o+, K7s+, KTo+, Q9s+" },
        ].map(({ pos, hands }) => (
          <div key={pos} className="row-item">
            <div>
              <div className="label-sm" style={{color:"var(--accent)"}}>{pos}</div>
              <div className="label-xs" style={{fontFamily:"monospace",marginTop:3}}>{hands}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ICM tips */}
      <div className="card">
        <div className="section-title">💡 ICM 핵심 원칙</div>
        {[
          "버블 근처에서는 칩EV가 아닌 $EV로 판단",
          "버블에서 빅스택은 압박, 숏스택은 타이트",
          "같은 스택끼리는 리스크 회피 (서로 콜 삼가)",
          "파이널테이블 입성 후 레인지 다시 조정",
          "숏스택 올인에 콜할 때 팟오즈 + ICM 모두 계산",
        ].map((tip, i) => (
          <div key={i} className="row-item">
            <span className="label-xs" style={{lineHeight:1.6}}>· {tip}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
