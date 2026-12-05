"use client";
import { useEffect, useState } from "react";
import styles from "./StartScreen.module.css";
import { LangSelect, useI18n } from "@/lib/i18n";

type Mode = "login" | "register";

export default function StartScreen() {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState<{ username: string } | null>(null);

  useEffect(() => {
    fetch("/api/auth/session").then(r => r.json()).then(d => setUser(d.user)).catch(() => {});
    const params = new URLSearchParams(window.location.search);
    if (params.has("authError")) setError("google");
  }, []);

  async function submit() {
    setError("");
    if (mode === "register" && password !== confirm) return setError(t("pwMismatch"));
    setBusy(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("authFailed"));
      if (mode === "register" && !data.success) throw new Error(data.error || t("regFailed"));
      window.location.href = "/game";
    } catch (e) {
      setError(e instanceof Error ? e.message : t("wrong"));
    } finally { setBusy(false); }
  }

  return <main className={styles.screen}>
    <header className={styles.header}><div className={styles.logo}><img src="/logo.svg" alt="" />BBP</div><div className={styles.headerRight}>{user ? <><span>{t("hi", { name: user.username })}</span><button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); setUser(null); }}>{t("logout")}</button></> : <button onClick={() => setMode("login")}>{t("login")}</button>}<LangSelect /></div></header>
    <section className={styles.hero}>
      <div className={styles.copy}><p className={styles.eyebrow}>{t("eyebrow")}</p><h1>{t("title").split("|")[0]}<br/><span>{t("title").split("|")[1]}</span></h1><p className={styles.description}>{t("welcome")}</p>
        <div className={styles.actions}><button className={styles.primary} onClick={() => user ? window.location.assign("/game") : setMode("login")}>{t("play")}</button><button className={styles.secondary} onClick={() => user ? window.location.assign("/multiplayer") : setMode("login")}>{t("multiplayer")}</button></div>
        {!user && <p className={styles.hint}>{t("hint")}</p>}
      </div>
      <div className={styles.art} aria-hidden="true"><img className={`${styles.blockImg} ${styles.b1}`} src="/logo.svg" alt="" /><img className={`${styles.blockImg} ${styles.b2}`} src="/logo.svg" alt="" /><img className={`${styles.blockImg} ${styles.b3}`} src="/logo.svg" alt="" /><img className={styles.heroImg} src="/hero.svg" alt="" /></div>
    </section>
    {mode && <div className={styles.overlay} onMouseDown={e => { if (e.target === e.currentTarget) setMode(null); }}><section className={styles.modal}>
      <button className={styles.x} onClick={() => setMode(null)}>×</button><h2>{mode === "login" ? t("welcomeBack") : t("createAccount")}</h2><p>{mode === "login" ? t("loginSub") : t("registerSub")}</p>
      <label>{t("username")}<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" /></label>
      <label>{t("password")}<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
      {mode === "register" && <label>{t("confirmPassword")}<input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" /></label>}
      {error && <p className={styles.error}>{error === "google" ? t("googleFail") : error}</p>}
      <button className={styles.primary} disabled={busy} onClick={submit}>{busy ? t("wait") : mode === "login" ? t("login") : t("register")}</button>
      <button className={styles.google} onClick={() => window.location.assign("/api/auth/google")}>{t("google")}</button>
      <p className={styles.switch}>{mode === "login" ? t("newHere") : t("haveAccount")} <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>{mode === "login" ? t("register") : t("login")}</button></p>
    </section></div>}
  </main>;
}
