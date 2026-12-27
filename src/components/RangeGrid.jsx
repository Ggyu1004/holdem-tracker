import { ALL_HANDS, answerFor, answerLabel } from "../gto/ranges";

const COLORS = { raise: "var(--act-raise)", call: "var(--act-call)", fold: "var(--act-fold)" };

const background = (acts) =>
  acts.length === 1
    ? COLORS[acts[0]]
    : `linear-gradient(135deg, ${COLORS[acts[0]]} 50%, ${COLORS[acts[1]]} 50%)`;

export default function RangeGrid({ spot, selected, onSelect }) {
  return (
    <div className="hand-grid">
      {ALL_HANDS.map(hand => {
        const acts = answerFor(spot, hand);
        return (
          <button
            key={hand}
            className={`hand-cell ${acts[0] === "fold" ? "hand-fold" : ""} ${selected === hand ? "hand-selected" : ""}`}
            style={{ background: background(acts) }}
            aria-label={`${hand} ${answerLabel(spot, hand)}`}
            onClick={() => onSelect?.(hand)}
          >
            {hand}
          </button>
        );
      })}
    </div>
  );
}
