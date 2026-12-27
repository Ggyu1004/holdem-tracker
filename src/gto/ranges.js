// 프리플랍 레인지 데이터와 판정 로직.
// 기준: 8인 토너먼트, 앤티 있음, 약 40BB, 칩EV.
// 솔버 출력이 아니라 일반적인 GTO 경향을 단순화해 직접 작성한 근사치다.

export const RANKS = "AKQJT98765432";

export const comboCount = (hand) =>
  hand.length === 2 ? 6 : hand[2] === "s" ? 4 : 12;

// 13x13 표의 (행, 열) → 핸드. 대각선 위는 수딧, 아래는 오프수딧.
export const cellHand = (row, col) => {
  if (row === col) return RANKS[row] + RANKS[row];
  return row < col
    ? RANKS[row] + RANKS[col] + "s"
    : RANKS[col] + RANKS[row] + "o";
};

export const ALL_HANDS = Array.from({ length: 169 }, (_, i) =>
  cellHand(Math.floor(i / 13), i % 13));

const HAND_SET = new Set(ALL_HANDS);

// "aks", "KAs", "1010" 같은 입력을 표준 표기로 바꾼다. 해석할 수 없으면 null.
export const normalizeHand = (input) => {
  const s = formatHandInput(input);
  let [a, b] = s;
  if (RANKS.indexOf(a) > RANKS.indexOf(b)) [a, b] = [b, a];
  const hand = a + b + s.slice(2);
  return HAND_SET.has(hand) ? hand : null;
};

// 입력 중 표시용: 숫자/문자는 대문자, s/o는 소문자.
export const formatHandInput = (input) => {
  const s = String(input || "").replace(/\s/g, "").replace(/10/g, "T");
  return s.slice(0, 2).toUpperCase() + s.slice(2, 3).toLowerCase();
};

// "66+, A4s+, KTs-K7s, QJo" → 핸드 배열
export const parseRange = (text) => {
  const out = [];
  for (const token of text.split(",").map(t => t.trim()).filter(Boolean)) {
    const m = token.match(/^([2-9TJQKA])([2-9TJQKA])([so]?)(\+|-([2-9TJQKA])([2-9TJQKA])([so]?))?$/);
    if (!m) throw new Error(`잘못된 레인지 표기: ${token}`);
    const [, a, b, suit, tail, a2, b2, suit2] = m;
    const pair = a === b;
    if (pair ? suit : !suit) throw new Error(`잘못된 레인지 표기: ${token}`);
    const hi = RANKS.indexOf(a);
    const lo = RANKS.indexOf(b);
    let from = lo;
    let to = lo;
    if (tail === "+") {
      from = pair ? 0 : hi + 1;
    } else if (tail) {
      if (suit2 !== suit || (pair ? a2 !== b2 : a2 !== a)) throw new Error(`잘못된 레인지 표기: ${token}`);
      to = RANKS.indexOf(b2);
    }
    if (from > to || (!pair && from <= hi)) throw new Error(`잘못된 레인지 표기: ${token}`);
    for (let i = from; i <= to; i++) {
      out.push(pair ? RANKS[i] + RANKS[i] : a + RANKS[i] + suit);
    }
  }
  return out;
};

// raise/call: 항상 그 액션. raiseCall/raiseFold/callFold: 두 액션 모두 가능한 경계 핸드.
// 어디에도 없는 핸드는 폴드.
export const GROUP_ACTIONS = {
  raise: ["raise"],
  call: ["call"],
  raiseCall: ["raise", "call"],
  raiseFold: ["raise", "fold"],
  callFold: ["call", "fold"],
};

export const RFI = {
  UTG: {
    raise: "66+, A4s+, K9s+, QTs+, JTs, AJo+, KQo",
    raiseFold: "55, A3s, K8s, Q9s, J9s, T9s, ATo, KJo",
  },
  "UTG+1": {
    raise: "55+, A2s+, K8s+, Q9s+, J9s+, T9s, ATo+, KJo+",
    raiseFold: "44, K7s, 98s, QJo",
  },
  LJ: {
    raise: "44+, A2s+, K6s+, Q8s+, J8s+, T8s+, 98s, ATo+, KTo+, QJo",
    raiseFold: "33, K5s, 87s, 76s, A9o, QTo, JTo",
  },
  HJ: {
    raise: "33+, A2s+, K4s+, Q7s+, J8s+, T8s+, 97s+, 87s, 76s, A9o+, KTo+, QTo+, JTo",
    raiseFold: "22, K3s, Q6s, J7s, 65s, A8o, A5o, K9o",
  },
  CO: {
    raise: "22+, A2s+, K2s+, Q5s+, J7s+, T7s+, 97s+, 86s+, 76s, 65s, 54s, A7o+, A5o, K9o+, QTo+, JTo",
    raiseFold: "Q4s, J6s, 96s, 75s, A6o, A4o, K8o, Q9o, J9o, T9o",
  },
  BTN: {
    raise: "22+, A2s+, K2s+, Q2s+, J4s+, T6s+, 96s+, 85s+, 75s+, 64s+, 54s, A2o+, K7o+, Q8o+, J8o+, T8o+, 98o",
    raiseFold: "J3s-J2s, T5s, 95s, 84s, 74s, 63s, 53s, 43s, K6o-K5o, Q7o, J7o, 97o, 87o",
  },
  SB: {
    raise: "77+, A8s+, KTs+, QTs+, JTs, ATo+, KJo+",
    raiseCall: "66-55, A5s-A2s, K9s, Q9s, J9s, T9s, A9o-A7o, KTo, QJo",
    call: "44-22, A7s-A6s, K8s-K2s, Q8s-Q2s, J8s-J2s, T8s-T3s, 94s+, 84s+, 73s+, 63s+, 52s+, 42s+, A6o-A2o, K9o-K2o, QTo-Q5o, J7o+, T7o+, 96o+, 86o+, 75o+, 65o, 54o",
    callFold: "T2s, 93s-92s, 83s, 62s, 32s, Q4o-Q2o, J6o-J5o, T6o, 85o, 64o",
  },
};

export const VS_OPEN = {
  BB: {
    UTG: {
      raise: "QQ+, AKs, AKo",
      raiseCall: "JJ, AQs, KQs, A5s-A4s",
      call: "TT-22, AJs-A6s, A3s-A2s, KJs-K5s, Q8s+, J8s+, T7s+, 97s+, 86s+, 75s+, 65s, 54s, AQo-ATo, KJo+, QJo",
      callFold: "K4s-K2s, Q7s-Q5s, J7s, 96s, 64s, 53s, 43s, A9o, KTo, QTo, JTo",
    },
    HJ: {
      raise: "JJ+, AQs+, AKo",
      raiseCall: "TT, AJs, KQs-KJs, A5s-A4s, AQo",
      call: "99-22, ATs-A6s, A3s-A2s, KTs-K2s, Q5s+, J7s+, T7s+, 96s+, 86s+, 75s+, 64s+, 53s+, 43s, AJo-A8o, A5o, KTo+, QTo+, JTo",
      callFold: "Q4s-Q2s, J6s-J5s, T6s, 85s, 74s, A7o-A6o, A4o, K9o, Q9o, J9o, T9o",
    },
    CO: {
      raise: "JJ+, AQs+, AKo",
      raiseCall: "TT-99, AJs-ATs, KQs-KTs, QJs, A5s-A4s, AQo",
      call: "88-22, A9s-A6s, A3s-A2s, K9s-K2s, QTs-Q2s, J5s+, T6s+, 96s+, 85s+, 74s+, 64s+, 53s+, 43s, AJo-A3o, K9o+, Q9o+, J9o+, T9o",
      callFold: "J4s-J2s, T5s, 95s, 84s, 63s, 52s, 42s, A2o, K8o-K7o, Q8o, J8o, T8o, 98o, 87o",
    },
    BTN: {
      raise: "TT+, AJs+, KQs, AQo+",
      raiseCall: "99-88, ATs, KJs-KTs, QJs, JTs, A5s-A2s, AJo, KQo",
      call: "77-22, A9s-A6s, K9s-K2s, QTs-Q2s, J9s-J2s, T5s+, 95s+, 84s+, 74s+, 63s+, 52s+, 42s+, ATo-A2o, KJo-K6o, Q8o+, J8o+, T8o+, 97o+, 87o, 76o",
      callFold: "T4s-T2s, 94s-93s, 73s, 62s, 32s, K5o-K2o, Q7o-Q6o, J7o, T7o, 86o, 65o, 54o",
    },
    SB: {
      raise: "99+, ATs+, KJs+, AQo+",
      raiseCall: "88-77, A9s-A8s, KTs, QTs+, JTs, A5s-A2s, AJo-ATo, KQo",
      call: "66-22, A7s-A6s, K9s-K2s, Q9s-Q2s, J9s-J2s, T4s+, 95s+, 84s+, 74s+, 63s+, 52s+, 42s+, A9o-A2o, KJo-K4o, Q7o+, J7o+, T7o+, 97o+, 86o+, 76o, 65o",
      callFold: "T3s-T2s, 94s-92s, 83s, 73s, 62s, 32s, K3o-K2o, Q6o-Q5o, J6o, T6o, 96o, 75o, 54o",
    },
  },
  BTN: {
    UTG: {
      raise: "QQ+, AKs, AKo",
      raiseCall: "JJ, AQs, KQs, A5s-A4s",
      call: "TT-66, AJs-ATs, KJs-KTs, QTs+, JTs, T9s, AQo",
      callFold: "55-44, A9s-A8s, 98s, 87s, 76s, AJo, KQo",
    },
    HJ: {
      raise: "JJ+, AQs+, AKo",
      raiseCall: "TT, AJs, KQs, A5s-A4s, AQo",
      call: "99-55, ATs-A8s, KJs-KTs, QTs+, J9s+, T9s, 98s, AJo, KQo",
      callFold: "44-22, A7s-A6s, A3s, K9s, Q9s, 87s, 76s, 65s, ATo, KJo",
    },
    CO: {
      raise: "JJ+, AQs+, AKo, AQo",
      raiseCall: "TT-99, AJs-ATs, KQs-KJs, A5s-A4s, AJo, KQo",
      call: "88-44, A9s-A7s, KTs-K9s, Q9s+, J9s+, T9s, 98s, 87s",
      callFold: "33-22, A6s, A3s-A2s, K8s, T8s, 76s, 65s, ATo, KJo, QJo",
    },
  },
};

const buildSpot = (id, meta, groups) => {
  const answers = {};
  for (const [group, text] of Object.entries(groups)) {
    for (const hand of parseRange(text)) answers[hand] = GROUP_ACTIONS[group];
  }
  const canCall = "call" in groups;
  return {
    id,
    ...meta,
    answers,
    actions: canCall ? ["raise", "call", "fold"] : ["raise", "fold"],
  };
};

export const SPOTS = [
  ...Object.entries(RFI).map(([hero, groups]) =>
    buildSpot(`rfi:${hero}`, { type: "rfi", hero, villain: null }, groups)),
  ...Object.entries(VS_OPEN).flatMap(([hero, byVillain]) =>
    Object.entries(byVillain).map(([villain, groups]) =>
      buildSpot(`vsOpen:${hero}:${villain}`, { type: "vsOpen", hero, villain }, groups))),
];

export const findSpot = (type, hero, villain) =>
  SPOTS.find(s => s.type === type && s.hero === hero && (type === "rfi" || s.villain === villain));

export const answerFor = (spot, hand) => spot.answers[hand] || ["fold"];

export const actionLabel = (spot, action) => {
  if (action === "fold") return "폴드";
  if (spot.type === "rfi") return action === "raise" ? "레이즈" : "림프";
  return action === "raise" ? "3벳" : "콜";
};

export const answerLabel = (spot, hand) =>
  answerFor(spot, hand).map(a => actionLabel(spot, a)).join(" 또는 ");

export const spotTitle = (spot) =>
  spot.type === "rfi" ? `${spot.hero} 오픈` : `${spot.hero} vs ${spot.villain} 오픈`;

// 액션별 비중(%). 경계 핸드는 절반씩 센다.
export const spotShares = (spot) => {
  const sum = { raise: 0, call: 0, fold: 0 };
  for (const hand of ALL_HANDS) {
    const acts = answerFor(spot, hand);
    for (const a of acts) sum[a] += comboCount(hand) / acts.length;
  }
  return Object.fromEntries(Object.entries(sum).map(([a, n]) => [a, (n / 1326) * 100]));
};

// 정답이 갈리는 경계 근처 핸드가 더 자주 나오도록 가중치를 둔다.
const quizWeight = (spot, index) => {
  const key = (h) => answerFor(spot, h).join();
  const mine = key(ALL_HANDS[index]);
  const row = Math.floor(index / 13);
  const col = index % 13;
  const nearEdge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dr, dc]) => {
    const r = row + dr;
    const c = col + dc;
    return r >= 0 && r < 13 && c >= 0 && c < 13 && key(cellHand(r, c)) !== mine;
  });
  return nearEdge ? 5 : 1;
};

export const pickQuestion = (spots, random = Math.random) => {
  const spot = spots[Math.floor(random() * spots.length)];
  const weights = ALL_HANDS.map((_, i) => quizWeight(spot, i));
  let left = random() * weights.reduce((a, b) => a + b, 0);
  const i = weights.findIndex(w => (left -= w) < 0);
  return { spot, hand: ALL_HANDS[i] };
};

const MIN_STACK_BB = 25;
const neutral = (message) => ({ correct: null, message });

// 핸드리뷰의 첫 프리플랍 액션을 차트와 비교한다.
// situation이 없는 예전 기록은 "앞 전원 폴드"로 본다.
export const checkGTO = ({ heroPos, villainPos, heroHand, stackBB, situation = "rfi", action }) => {
  const hand = normalizeHand(heroHand);
  if (!hand) return neutral("핸드를 AKs, AKo, QQ 형식으로 입력해주세요 (s=수딧, o=오프수딧)");
  if (stackBB && Number(stackBB) < MIN_STACK_BB) {
    return neutral(`이 차트는 약 40BB 기준이라 ${MIN_STACK_BB}BB 미만은 판정하지 않아요`);
  }
  const spot = findSpot(situation, heroPos, villainPos);
  if (!spot) {
    return neutral(situation === "rfi"
      ? `${heroPos} 오픈 상황은 차트가 없어요`
      : `${heroPos} vs ${villainPos} 오픈 상황은 아직 차트가 없어요`);
  }
  const played = {
    fold: "fold",
    call: "call",
    raise: "raise",
    ...(situation === "vsOpen" ? { "3bet": "raise" } : {}),
  }[action];
  if (!played) return neutral(`이 상황에서 ${action} 액션은 차트로 판정할 수 없어요`);

  const correct = answerFor(spot, hand).includes(played);
  const best = answerLabel(spot, hand);
  return {
    correct,
    message: correct
      ? `✅ ${spotTitle(spot)} · ${hand}: ${actionLabel(spot, played)} OK (차트: ${best})`
      : `⚠️ ${spotTitle(spot)} · ${hand}: 차트는 ${best}, 실제는 ${actionLabel(spot, played)}`,
  };
};
