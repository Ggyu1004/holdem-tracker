// Simple localStorage-based store
const KEYS = {
  sessions: "hm-sessions",
  hands: "hm-hands",
  quiz: "hm-quiz",
};

export const load = (key, fallback = []) => {
  try {
    const v = localStorage.getItem(KEYS[key]);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
};

export const save = (key, data) => {
  localStorage.setItem(KEYS[key], JSON.stringify(data));
};

export const INITIAL_DEFICIT = -10144500;
export const MONTHLY_BUDGET = 500000;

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

export const POSITIONS = ["UTG", "UTG+1", "LJ", "HJ", "CO", "BTN", "SB", "BB"];
export const STREETS = ["프리플랍", "플랍", "턴", "리버"];
export const ACTIONS = ["fold", "check", "call", "raise", "bet", "3bet", "4bet", "all-in"];
export const MISTAKE_TAGS = ["레인지 실수", "베팅사이즈", "블러프 타이밍", "밸류 미스", "폴드 실수", "콜 실수", "틸트", "ICM 실수", "기타"];
