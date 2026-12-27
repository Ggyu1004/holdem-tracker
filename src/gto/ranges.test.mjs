import test from "node:test";
import assert from "node:assert/strict";
import {
  ALL_HANDS, RFI, VS_OPEN, SPOTS, parseRange, normalizeHand, formatHandInput,
  answerFor, spotShares, pickQuestion, checkGTO, comboCount,
} from "./ranges.js";

test("169개 핸드, 1326 콤보", () => {
  assert.equal(new Set(ALL_HANDS).size, 169);
  assert.equal(ALL_HANDS.reduce((a, h) => a + comboCount(h), 0), 1326);
});

test("레인지 표기 해석", () => {
  assert.deepEqual(parseRange("QQ+, ATs+, K9s-K7s, 54o"),
    ["AA", "KK", "QQ", "AKs", "AQs", "AJs", "ATs", "K9s", "K8s", "K7s", "54o"]);
  for (const bad of ["AK", "AAs", "2As", "K7s-K9s", "K9s-Q7s", "xx"]) {
    assert.throws(() => parseRange(bad), undefined, bad);
  }
});

test("한 상황 안에서 핸드가 중복 배정되지 않음", () => {
  const all = { ...RFI };
  for (const [h, m] of Object.entries(VS_OPEN)) for (const [v, g] of Object.entries(m)) all[`${h} vs ${v}`] = g;
  for (const [name, groups] of Object.entries(all)) {
    const hands = parseRange(Object.values(groups).join(","));
    const dup = hands.filter((h, i) => hands.indexOf(h) !== i);
    assert.deepEqual(dup, [], name);
  }
});

test("오픈 레인지는 뒤 포지션일수록 넓고, 앞 포지션 핸드를 포함", () => {
  const order = ["UTG", "UTG+1", "LJ", "HJ", "CO", "BTN"].map(p => SPOTS.find(s => s.id === `rfi:${p}`));
  for (let i = 1; i < order.length; i++) {
    assert.ok(spotShares(order[i]).raise > spotShares(order[i - 1]).raise);
    for (const h of ALL_HANDS) {
      if (answerFor(order[i - 1], h).includes("raise")) {
        assert.ok(answerFor(order[i], h).includes("raise"), `${order[i].hero} ${h}`);
      }
    }
  }
});

test("BB 방어는 오프너가 뒤 포지션일수록 넓음", () => {
  const folds = ["UTG", "HJ", "CO", "BTN", "SB"].map(v => spotShares(SPOTS.find(s => s.id === `vsOpen:BB:${v}`)).fold);
  for (let i = 1; i < folds.length; i++) assert.ok(folds[i] < folds[i - 1], folds.join());
});

test("같은 무늬·하이카드에서 킥커가 높으면 폴드 전용이 되지 않음", () => {
  const R = "AKQJT98765432";
  for (const s of SPOTS) for (const suit of ["s", "o"]) for (let a = 0; a < 12; a++) {
    if (a === 0) continue; // A5/A4 휠 에이스는 의도적으로 A6보다 우선
    let seenFold = null;
    for (let b = a + 1; b < 13; b++) {
      const h = R[a] + R[b] + suit;
      const fold = answerFor(s, h).join() === "fold";
      if (fold) seenFold = h;
      else assert.equal(seenFold, null, `${s.id}: ${seenFold} 폴드인데 ${h} 플레이`);
    }
  }
});

test("핸드 입력 정규화", () => {
  assert.equal(normalizeHand("AKS"), "AKs"); // 예전 버그로 저장된 값
  assert.equal(normalizeHand("kao"), "AKo");
  assert.equal(normalizeHand("1010"), "TT");
  assert.equal(normalizeHand("a10s"), "ATs");
  for (const bad of ["AK", "", "A", "QQs", "xyz", undefined]) assert.equal(normalizeHand(bad), null);
  assert.equal(formatHandInput("aKS"), "AKs");
});

test("핸드리뷰 판정", () => {
  const base = { heroPos: "BTN", villainPos: "BB", heroHand: "AKS", action: "raise" };
  assert.equal(checkGTO(base).correct, true);
  assert.equal(checkGTO({ ...base, action: "fold" }).correct, false);
  assert.equal(checkGTO({ ...base, heroPos: "UTG+1", heroHand: "AA" }).correct, true);
  assert.equal(checkGTO({ ...base, heroHand: "72o" }).correct, false);
  assert.equal(checkGTO({ ...base, heroPos: "BB" }).correct, null);
  assert.equal(checkGTO({ ...base, stackBB: "12" }).correct, null);
  assert.equal(checkGTO({ ...base, action: "3bet" }).correct, null);
  const vs = { heroPos: "BB", villainPos: "BTN", heroHand: "AA", situation: "vsOpen" };
  assert.equal(checkGTO({ ...vs, action: "3bet" }).correct, true);
  assert.equal(checkGTO({ ...vs, action: "fold" }).correct, false);
});

test("퀴즈 출제는 항상 유효한 핸드", () => {
  for (const r of [0, 0.5, 0.999999999]) {
    assert.ok(ALL_HANDS.includes(pickQuestion(SPOTS, () => r).hand));
  }
});
