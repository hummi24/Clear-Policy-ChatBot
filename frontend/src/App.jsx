import { useEffect, useState } from "react";
import Nav from "./components/Nav.jsx";
import Footer from "./components/Footer.jsx";
import HomeScreen from "./components/HomeScreen.jsx";
import GateScreen from "./components/GateScreen.jsx";
import ChatScreen from "./components/ChatScreen.jsx";
import DashboardScreen from "./components/DashboardScreen.jsx";
import UnrelatedScreen from "./components/UnrelatedScreen.jsx";
import { CANNED } from "./answers.js";
import { askQuestion, dashboardLogin, fetchConfig } from "./api.js";

// Screen/state machine ported from the design mockup's data-dc-script
// Component class (project "Chatbot UI mockups", "UN Policy Assistant.dc.html").
export default function App() {
  const [screen, setScreen] = useState("home");
  const [pw, setPw] = useState("");
  const [pwErr, setPwErr] = useState(false);
  const [pwChecking, setPwChecking] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([]);
  const [turn, setTurn] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  // MAX_QUESTIONS_PER_SESSION in retrieval.py - fetched so this can't drift
  // from the backend's actual cap. Falls back to that same default if the
  // backend isn't reachable yet.
  const [maxQuestions, setMaxQuestions] = useState(5);

  useEffect(() => {
    fetchConfig()
      .then((c) => setMaxQuestions(c.maxQuestionsPerSession))
      .catch(() => {});
  }, []);

  const goHome = () => setScreen("home");
  const goChat = () => setScreen("chat");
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

  const submitPw = async (e) => {
    e.preventDefault();
    setPwChecking(true);
    try {
      const ok = await dashboardLogin(pw);
      if (ok) {
        setUnlocked(true);
        setPwErr(false);
        setScreen("dash");
      } else {
        setPwErr(true);
      }
    } catch {
      setPwErr(true);
    } finally {
      setPwChecking(false);
    }
  };

  const atLimit = turn >= maxQuestions;

  const ask = async (q, given) => {
    if (atLimit || isLoading) return;
    const fallback = given || CANNED[turn % CANNED.length];
    const history = messages.map((m) => ({ role: m.isUser ? "user" : "assistant", content: m.text }));
    setTurn((t) => t + 1);
    setDraft("");
    setMessages((m) => [...m, { isUser: true, isBot: false, text: q }]);
    setIsLoading(true);
    try {
      const reply = await askQuestion(q, history, fallback);
      setMessages((m) => [
        ...m,
        { isUser: false, isBot: true, text: reply.text, cite: reply.cite, sources: reply.sources, relatedPolicies: reply.relatedPolicies },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const send = (e) => {
    e.preventDefault();
    const q = draft.trim();
    if (q) ask(q);
  };

  const newThread = () => {
    setMessages([]);
    setDraft("");
    setTurn(0);
    setScreen("chat");
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--color-bg)", color: "var(--color-text)", fontFamily: "var(--font-body)" }}>
      <Nav onGoHome={goHome} onGoChat={goChat} onGoDash={goDash} />

      {screen === "home" && <HomeScreen onGoChat={goChat} onGoDash={goDash} />}

      {screen === "gate" && (
        <GateScreen
          pw={pw}
          pwErr={pwErr}
          pwChecking={pwChecking}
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
          atLimit={atLimit}
          maxQuestions={maxQuestions}
          isLoading={isLoading}
        />
      )}

      {screen === "dash" && <DashboardScreen onGoUnrelated={goUnrelated} />}

      {screen === "unrelated" && <UnrelatedScreen onGoDash={() => setScreen("dash")} />}

      <Footer />
    </div>
  );
}
