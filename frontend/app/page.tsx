"use client";

import { FormEvent, useState } from "react";

type Source = { document: string; page: number | null; excerpt: string };
type Message = { role: "user" | "assistant"; content: string; sources?: Source[] };

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function Home() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Login failed");
      setToken(data.access_token);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to sign in"); }
    finally { setBusy(false); }
  }

  async function ask(event: FormEvent) {
    event.preventDefault(); if (!question.trim() || !token) return;
    const prompt = question.trim(); setQuestion(""); setError(""); setMessages((old) => [...old, { role: "user", content: prompt }]); setBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ question: prompt }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Request failed");
      setMessages((old) => [...old, { role: "assistant", content: data.answer, sources: data.sources || [] }]);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to get an answer"); }
    finally { setBusy(false); }
  }

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="brand-mark">H</span><div><strong>HYUNDAI</strong><small>AI AUTOMOTIVE ASSISTANT</small></div></div><span className="status">BROCHURE-GROUNDED AI</span></header>
    <section className="hero"><p className="eyebrow">YOUR DIGITAL VEHICLE CONSULTANT</p><h1>Find the Hyundai<br/><span>that fits your journey.</span></h1><p className="intro">Ask questions, compare models, and explore features using information retrieved from uploaded Hyundai brochures.</p></section>
    {!token ? <section className="auth-card"><h2>Sign in to continue</h2><p>Use your registered account to access the assistant.</p><form onSubmit={signIn}><label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label><label>Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" /></label><button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button></form><p className="hint">New users can register through the API at <code>/docs</code>.</p></section> : <section className="chat-card"><div className="chat-head"><div><h2>Hyundai AI Assistant</h2><p>Answers are grounded in your indexed brochures.</p></div><button className="ghost" onClick={() => { setToken(""); setMessages([]); }}>Sign out</button></div><div className="suggestions"><button onClick={() => setQuestion("What are the key features of the Hyundai Alcazar?")}>Alcazar features</button><button onClick={() => setQuestion("Compare Hyundai Alcazar and Creta using the brochures.")}>Alcazar vs Creta</button><button onClick={() => setQuestion("What are the available Alcazar variants?")}>Alcazar variants</button><button onClick={() => setQuestion("Compare Hyundai i20 and Aura.")}>i20 vs Aura</button></div><div className="messages">{messages.length === 0 && <div className="empty"><div className="spark">✦</div><h3>What would you like to know?</h3><p>Ask about features, variants, or compare two models.</p></div>}{messages.map((message, index) => <article className={`message ${message.role}`} key={index}><b>{message.role === "user" ? "You" : "Hyundai Assistant"}</b><p>{message.content}</p>{message.sources?.length ? <div className="sources"><strong>Sources</strong>{message.sources.map((source, i) => <details key={i}><summary>{source.document} · page {source.page ?? "—"}</summary><p>{source.excerpt}</p></details>)}</div> : null}</article>)}</div><form className="composer" onSubmit={ask}><textarea value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about Hyundai vehicles…" rows={2}/><button disabled={busy || !question.trim()}>{busy ? "Thinking…" : "Ask assistant"}</button></form></section>}
    {error && <p className="error">{error}</p>}
    <footer>Vehicle information is limited to the brochures indexed by the administrator. Unverified details should be treated as unknown.</footer>
  </main>;
}
