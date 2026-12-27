import { useState } from "react";
import Dashboard from "./pages/Dashboard";
import Sessions from "./pages/Sessions";
import HandReview from "./pages/HandReview";
import StackGuide from "./pages/StackGuide";
import Gto from "./pages/Gto";
import Nav from "./components/Nav";
import "./index.css";

export default function App() {
  const [page, setPage] = useState("dashboard");
  return (
    <div className="app">
      <div className="page-content">
        {page === "dashboard" && <Dashboard />}
        {page === "sessions"  && <Sessions />}
        {page === "hands"     && <HandReview />}
        {page === "gto"       && <Gto />}
        {page === "stack"     && <StackGuide />}
      </div>
      <Nav page={page} setPage={setPage} />
    </div>
  );
}
