// Simple localStorage-based store
const KEYS = {
  sessions: "hm-sessions",
  hands: "hm-hands",
};

export const load = (key) => {
  try {
    const v = localStorage.getItem(KEYS[key]);
    return v ? JSON.parse(v) : [];
  } catch { return []; }
};

export const save = (key, data) => {
  localStorage.setItem(KEYS[key], JSON.stringify(data));
};

export const INITIAL_DEFICIT = -10144500;
export const MONTHLY_BUDGET = 500000;

// GTO preflop ranges (simplified, tournament ICM-adjusted)
export const GTO_RANGES = {
  RFI: {
    UTG: ["AA","KK","QQ","JJ","TT","99","88","AKs","AQs","AJs","ATs","AKo","AQo","KQs","KJs"],
    HJ:  ["AA","KK","QQ","JJ","TT","99","88","77","AKs","AQs","AJs","ATs","A9s","AKo","AQo","AJo","KQs","KJs","KTs","QJs"],
    CO:  ["AA","KK","QQ","JJ","TT","99","88","77","66","AKs","AQs","AJs","ATs","A9s","A8s","AKo","AQo","AJo","ATo","KQs","KJs","KTs","K9s","QJs","QTs","JTs"],
    BTN: ["AA","KK","QQ","JJ","TT","99","88","77","66","55","44","AKs","AQs","AJs","ATs","A9s","A8s","A7s","A6s","A5s","A4s","A3s","A2s","AKo","AQo","AJo","ATo","A9o","KQs","KJs","KTs","K9s","K8s","QJs","QTs","Q9s","JTs","J9s","T9s","98s","87s","76s","65s"],
    SB:  ["AA","KK","QQ","JJ","TT","99","88","77","66","55","44","33","22","AKs","AQs","AJs","ATs","A9s","A8s","A7s","A6s","A5s","A4s","A3s","A2s","AKo","AQo","AJo","ATo","A9o","A8o","KQs","KJs","KTs","K9s","K8s","K7s","QJs","QTs","Q9s","JTs","J9s","T9s","T8s","98s","97s","87s","86s","76s","75s","65s","54s"],
  },
  "3BET_vs_RFI": {
    BB: ["AA","KK","QQ","JJ","TT","AKs","AQs","AJs","AKo","AQo","A5s","A4s","76s","65s","54s"],
  }
};

export const checkGTO = (position, hand, action) => {
  const range = GTO_RANGES.RFI[position] || [];
  const inRange = range.includes(hand);
  if (action === "raise" || action === "open") {
    return { correct: inRange, message: inRange ? "✅ GTO 레인지 내 오픈" : "⚠️ GTO 레인지 외 오픈 — 폴드 또는 림프가 나을 수 있음" };
  }
  if (action === "fold") {
    return { correct: !inRange, message: !inRange ? "✅ 레인지 외 핸드 폴드 — 올바른 판단" : "⚠️ 레인지 내 핸드 폴드 — 오픈을 고려해보세요" };
  }
  return { correct: null, message: "액션을 분석 중..." };
};

export const STACK_STRATEGY = [
  { bb: [1, 10],    push: "모든 핸드 올인 or 폴드 (Push/Fold 전략)", color: "#ef4444", label: "위기" },
  { bb: [10, 15],   push: "타이트한 Push/Fold. 레인지: AA-77, AK-AT, KQs", color: "#f97316", label: "단타" },
  { bb: [15, 25],   push: "포지션 중요. 스틸 적극적으로. 3bet 올인 가능", color: "#eab308", label: "짧음" },
  { bb: [25, 40],   push: "일반 토너 플레이. 포지션별 레인지 준수", color: "#84cc16", label: "보통" },
  { bb: [40, 70],   push: "딥스택 전략. 블러프 가능. 포스트플랍 중요", color: "#22c55e", label: "여유" },
  { bb: [70, 999],  push: "칩리더 모드. 압박 가능. ICM 고려하며 플레이", color: "#10b981", label: "대형" },
];

export const getStackStrategy = (bb) => {
  return STACK_STRATEGY.find(s => bb >= s.bb[0] && bb < s.bb[1]) || STACK_STRATEGY[STACK_STRATEGY.length - 1];
};

export const POSITIONS = ["UTG", "UTG+1", "HJ", "CO", "BTN", "SB", "BB"];
export const STREETS = ["프리플랍", "플랍", "턴", "리버"];
export const ACTIONS = ["fold", "check", "call", "raise", "bet", "3bet", "4bet", "all-in"];
export const MISTAKE_TAGS = ["레인지 실수", "베팅사이즈", "블러프 타이밍", "밸류 미스", "폴드 실수", "콜 실수", "틸트", "ICM 실수", "기타"];
