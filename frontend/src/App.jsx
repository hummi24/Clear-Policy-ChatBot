import { useState } from "react";
import Nav from "./components/Nav.jsx";
import Footer from "./components/Footer.jsx";
import HomeScreen from "./components/HomeScreen.jsx";
import GateScreen from "./components/GateScreen.jsx";
import ChatScreen from "./components/ChatScreen.jsx";
import DashboardScreen from "./components/DashboardScreen.jsx";
import UnrelatedScreen from "./components/UnrelatedScreen.jsx";
import SettingsScreen from "./components/SettingsScreen.jsx";
import { CANNED } from "./answers.js";
import { askQuestion } from "./api.js";

// Screen/state machine ported from the design mockup's data-dc-script
// Component class (project "Chatbot UI mockups", "UN Policy Assistant.dc.html").
export default function App() {
  const [screen, setScreen] = useState("home");
  const [pw, setPw] = useState("");
  const [pwErr, setPwErr] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([]);
  const [turn, setTurn] = useState(0);

  const goHome = () => setScreen("home");
  const goChat = () => setScreen("chat");
  const goSettings = () => setScreen("settings");
  const goUnrelated = () => setScreen("unrelated");

  const goDash = () => {
    if (unlocked) {
      setScreen("dash");
    } else {
      setPw("");
      setPwErr(false);
      setScreen("gate");
    }
  };

  const submitPw = (e) => {
    e.preventDefault();
    if (pw.trim().length >= 4) {
      setUnlocked(true);
      setPwErr(false);
      setScreen("dash");
    } else {
      setPwErr(true);
    }
  };

  const ask = async (q, given) => {
    const fallback = given || CANNED[turn % CANNED.length];
    setTurn((t) => t + 1);
    setDraft("");
    setMessages((m) => [...m, { isUser: true, isBot: false, text: q }]);
    const reply = await askQuestion(q, fallback);
    setMessages((m) => [...m, { isUser: false, isBot: true, text: reply.text, cite: reply.cite }]);
  };

  const send = (e) => {
    e.preventDefault();
    const q = draft.trim();
    if (q) ask(q);
  };

  const newThread = () => {
    setMessages([]);
    setDraft("");
    setScreen("chat");
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--color-bg)", color: "var(--color-text)", fontFamily: "var(--font-body)" }}>
      <Nav onGoHome={goHome} onGoChat={goChat} onGoDash={goDash} onGoSettings={goSettings} />

      {screen === "home" && <HomeScreen onGoChat={goChat} onGoDash={goDash} />}

      {screen === "gate" && (
        <GateScreen
          pw={pw}
          pwErr={pwErr}
          onPwChange={(e) => {
            setPw(e.target.value);
            setPwErr(false);
          }}
          onSubmit={submitPw}
          onGoHome={goHome}
        />
      )}

      {screen === "chat" && (
        <ChatScreen
          messages={messages}
          draft={draft}
          onDraftChange={(e) => setDraft(e.target.value)}
          onSend={send}
          onSuggestionClick={(s) => ask(s.q, s.answer)}
          onNewThread={newThread}
        />
      )}

      {screen === "dash" && <DashboardScreen onGoUnrelated={goUnrelated} />}

      {screen === "unrelated" && <UnrelatedScreen onGoDash={() => setScreen("dash")} />}

      {screen === "settings" && <SettingsScreen onGoHome={goHome} />}

      <Footer />
    </div>
  );
}
