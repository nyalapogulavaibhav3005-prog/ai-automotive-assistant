"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Source = { document: string; page: number | null; excerpt: string };
type Message = { role: "user" | "assistant"; content: string; sources?: Source[] };
type User = { id: number; email: string; is_admin: boolean };
type DocumentItem = { id: number; filename: string; created_at: string };
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function Home() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<"register" | "login">("register");
  const [stage, setStage] = useState<"auth" | "upload" | "chat">("auth");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const restoredSession = useRef(false);

  async function detail(response: Response) {
    const data = await response.json().catch(() => ({}));
    return data.detail || "Request failed. Please try again.";
  }

  async function apiFetch(path: string, init: RequestInit = {}, accessToken = token) {
    const headers = new Headers(init.headers);
    if (accessToken) headers.set("Authorization", "Bearer " + accessToken);
    const response = await fetch(API_URL + path, { ...init, headers });
    if (response.status === 401 && accessToken) {
      sessionStorage.removeItem("hyundai_access_token");
      setToken(""); setUser(null); setDocuments([]); setMessages([]);
      setStage("auth"); setPassword("");
      setError("Your session has expired. Please sign in again."); setNotice("");
      throw new Error("Your session has expired. Please sign in again.");
    }
    return response;
  }

  async function loadWorkspace(accessToken: string) {
    const [meRes, docsRes] = await Promise.all([
      apiFetch("/api/auth/me", {}, accessToken),
      apiFetch("/api/documents", {}, accessToken),
    ]);
    if (!meRes.ok) throw new Error(await detail(meRes));
    if (!docsRes.ok) throw new Error(await detail(docsRes));
    setUser(await meRes.json());
    const docs: DocumentItem[] = await docsRes.json();
    setDocuments(docs);
    setStage("upload");
    setNotice(docs.length ? "Your brochure library is ready. You can add another brochure or continue to chat." : "Upload at least one official, text-readable Hyundai PDF brochure to unlock chat.");
  }

  // Restore the current tab session after a page refresh.
  useEffect(() => {
    if (restoredSession.current) return;
    restoredSession.current = true;
    const savedToken = sessionStorage.getItem("hyundai_access_token");
    if (!savedToken) return;
    setToken(savedToken);
    setBusy(true);
    loadWorkspace(savedToken)
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to restore your session"))
      .finally(() => setBusy(false));
    // Restore once on mount rather than rerunning after every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function authenticate(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "register") {
        const registration = await fetch(`${API_URL}/api/auth/register`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (!registration.ok) throw new Error(await detail(registration));
      }
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) throw new Error(await detail(response));
      const data = await response.json();
      sessionStorage.setItem("hyundai_access_token", data.access_token);
      setToken(data.access_token);
      await loadWorkspace(data.access_token);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to sign in"); }
    finally { setBusy(false); }
  }

  async function uploadBrochure(event: FormEvent) {
    event.preventDefault(); if (!file || !token) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const form = new FormData(); form.append("file", file);
      const response = await apiFetch("/api/documents/upload", { method: "POST", body: form });
      if (!response.ok) throw new Error(await detail(response));
      const result = await response.json();
      setFile(null);
      const input = document.getElementById("brochure-file") as HTMLInputElement | null;
      if (input) input.value = "";
      await loadWorkspace(token);
      setNotice(`Successfully indexed ${result.filename}: ${result.chunks_indexed} chunks from ${result.pages_with_text} pages.`);
    } catch (err) { setError(err instanceof Error ? err.message : "Brochure upload failed"); }
    finally { setBusy(false); }
  }

  async function ask(event: FormEvent) {
    event.preventDefault(); if (!question.trim() || !token) return;
    const prompt = question.trim(); setQuestion(""); setError("");
    setMessages((old) => [...old, { role: "user", content: prompt }]); setBusy(true);
    try {
      const response = await apiFetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt }),
      });
      if (!response.ok) throw new Error(await detail(response));
      const data = await response.json();
      setMessages((old) => [...old, { role: "assistant", content: data.answer, sources: data.sources || [] }]);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to get an answer"); }
    finally { setBusy(false); }
  }

  function signOut() {
    sessionStorage.removeItem("hyundai_access_token");
    setToken(""); setUser(null); setDocuments([]); setMessages([]);
    setStage("auth"); setPassword(""); setError(""); setNotice("");
  }

  return <main className="shell">
    <header className="topbar"><div className="brand"><span className="brand-mark">H</span><div><strong>HYUNDAI</strong><small>AI AUTOMOTIVE ASSISTANT</small></div></div><span className="status">BROCHURE-GROUNDED AI</span></header>
    <section className="hero"><p className="eyebrow">YOUR DIGITAL VEHICLE CONSULTANT</p><h1>Find the Hyundai<br/><span>that fits your journey.</span></h1><p className="intro">Ask questions, compare models, and explore features using information retrieved from uploaded Hyundai brochures.</p></section>

    {stage === "auth" && <section className="auth-card">
      <div className="auth-tabs"><button type="button" className={mode === "register" ? "active" : ""} onClick={() => { setMode("register"); setError(""); }}>Create account</button><button type="button" className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); }}>Sign in</button></div>
      <h2>{mode === "register" ? "Get started" : "Welcome back"}</h2><p>{mode === "register" ? "Create an account to set up your brochure library." : "Sign in to access your Hyundai assistant workspace."}</p>
      <form onSubmit={authenticate}><label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required minLength={mode === "register" ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "register" ? "At least 8 characters" : "Your password"}/></label><button disabled={busy}>{busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}</button></form>
      {mode === "register" && <p className="hint">The first account created in a fresh installation becomes the initial administrator.</p>}
    </section>}

    {stage === "upload" && user && <section className="upload-card">
      <div className="step-label">STEP 1 OF 2 · BROCHURE LIBRARY</div>
      <div className="upload-heading"><div><h2>Set up your Hyundai knowledge base</h2><p>At least one official, text-readable Hyundai brochure must be indexed before you can open the chat.</p></div><span className="role-pill">{user.is_admin ? "Administrator" : "Member"}</span></div>
      <div className="library-status"><strong>{documents.length} brochure{documents.length === 1 ? "" : "s"} indexed</strong>{documents.length ? <ul>{documents.map((doc) => <li key={doc.id}><span className="pdf-icon">PDF</span><span>{doc.filename}</span></li>)}</ul> : <p>No brochures have been indexed yet.</p>}</div>
      <form className="upload-form" onSubmit={uploadBrochure}><label htmlFor="brochure-file">Choose a Hyundai brochure (PDF)</label><input id="brochure-file" type="file" accept="application/pdf,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)}/><p className="hint">PDF only · Maximum 20 MB · Text-readable PDFs work best. Your upload will be available in the shared brochure library.</p><button disabled={busy || !file}>{busy ? "Uploading and indexing…" : "Upload and index brochure"}</button></form>
      {documents.length > 0 && <button className="continue-button" disabled={busy} onClick={() => { setStage("chat"); setError(""); }}>Continue to chat <span>→</span></button>}
      <button className="text-button" onClick={signOut}>Sign out</button>
    </section>}

    {stage === "chat" && <section className="chat-card">
      <div className="chat-head"><div><div className="step-label">STEP 2 OF 2 · ASK HYUNDAI</div><h2>Hyundai AI Assistant</h2><p>{documents.length} indexed brochure{documents.length === 1 ? "" : "s"} available.</p></div><div className="chat-actions"><button className="ghost" onClick={() => setStage("upload")}>Brochure library</button><button className="ghost" onClick={signOut}>Sign out</button></div></div>
      <div className="suggestions"><button onClick={() => setQuestion("What are the key features of the Hyundai Alcazar?")}>Alcazar features</button><button onClick={() => setQuestion("Compare Hyundai Alcazar and Creta using the brochures.")}>Alcazar vs Creta</button><button onClick={() => setQuestion("What are the available Alcazar variants?")}>Alcazar variants</button><button onClick={() => setQuestion("Compare Hyundai i20 and Aura.")}>i20 vs Aura</button></div>
      <div className="messages">{messages.length === 0 && <div className="empty"><div className="spark">✦</div><h3>What would you like to know?</h3><p>Ask about features, variants, or compare two models.</p></div>}{messages.map((message, index) => <article className={`message ${message.role}`} key={index}><b>{message.role === "user" ? "You" : "Hyundai Assistant"}</b><p>{message.content}</p>{message.sources?.length ? <div className="sources"><strong>Sources</strong>{message.sources.map((source, i) => <details key={i}><summary>{source.document} · page {source.page ?? "—"}</summary><p>{source.excerpt}</p></details>)}</div> : null}</article>)}</div>
      <form className="composer" onSubmit={ask}><textarea value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about Hyundai vehicles…" rows={2}/><button disabled={busy || !question.trim()}>{busy ? "Thinking…" : "Ask assistant"}</button></form>
    </section>}
    {notice && <p className="notice">{notice}</p>}{error && <p className="error">{error}</p>}
    <footer>Vehicle information is limited to the brochures indexed by the administrator. Unverified details should be treated as unknown.</footer>
  </main>;
}
