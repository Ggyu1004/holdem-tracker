export default function Nav({ page, setPage }) {
  const items = [
    { key: "dashboard", icon: "◈", label: "대시보드" },
    { key: "sessions",  icon: "◎", label: "세션" },
    { key: "hands",     icon: "◆", label: "핸드리뷰" },
    { key: "gto",       icon: "▦", label: "GTO" },
    { key: "stack",     icon: "▲", label: "스택관리" },
  ];
  return (
    <nav className="nav">
      {items.map(({ key, icon, label }) => (
        <button
          key={key}
          className={`nav-btn ${page === key ? "nav-active" : ""}`}
          onClick={() => setPage(key)}
        >
          <span className="nav-icon">{icon}</span>
          <span className="nav-label">{label}</span>
        </button>
      ))}
    </nav>
  );
}
