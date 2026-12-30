"use client";
import { useEffect, useState } from "react";
import styles from "./StartScreen.module.css";
import { LANGS, useLang, type Lang } from "../../lib/i18n";
import { useUiMode } from "../../lib/ui-mode";
import { useNewYearTheme } from "../../lib/new-year-theme";
import NewYearEffects from "../NewYearEffects";
import SocialHub from "./SocialHub";

type Mode = "login" | "register";

export default function StartScreen() {
  const { lang, setLang, t } = useLang();
  const { mode: uiMode, setMode: setUiMode } = useUiMode();
  const { enabled: newYearEnabled, toggle: toggleNewYear } = useNewYearTheme();
  const [mode, setMode] = useState<Mode | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [authErr, setAuthErr] = useState(false);
  const [user, setUser] = useState<{ username: string } | null>(null);
  const [socialOpen, setSocialOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session").then(r => r.json()).then(d => setUser(d.user)).catch(() => {});
    const params = new URLSearchParams(window.location.search);
    if (params.has("authError")) setAuthErr(true);
  }, []);

  async function submit() {
    setError(""); setAuthErr(false);
    if (mode === "register" && password !== confirm) return setError(t("pwMismatch"));
    setBusy(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Authentication failed.");
      if (mode === "register" && !data.success) throw new Error(data.error || "Registration failed.");
      window.location.href = "/game";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setBusy(false); }
  }

  const shownError = error || (authErr ? t("googleErr") : "");

  return <main className={`${styles.screen} ${newYearEnabled ? styles.newYear : ""}`}>
    {newYearEnabled && <NewYearEffects />}
    <header className={styles.header}><div className={styles.logo}><img src="/logo.svg" alt="" />BBP</div><div className={styles.headerRight}>{user ? <><span>{t("hi")} {user.username}</span><button className={styles.socialButton} onClick={() => setSocialOpen(true)}>{t("socialHub")}</button><button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); setUser(null); }}>{t("logout")}</button></> : <button onClick={() => setMode("login")}>{t("login")}</button>}<button onClick={toggleNewYear} aria-pressed={newYearEnabled}>{newYearEnabled ? t("newYearOn") : t("newYearTheme")}</button><button onClick={() => setUiMode(uiMode === "pc" ? "mobile" : "pc")}>{uiMode === "pc" ? t("mobileMode") : t("pcMode")}</button>{uiMode === "mobile" && <small className={styles.orientationModes}>{t("portraitMode")} · {t("landscapeMode")}</small>}<select aria-label={t("language")} value={lang} onChange={e => setLang(e.target.value as Lang)}>{LANGS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}</select></div></header>
    <section className={styles.hero}>
      <div className={styles.copy}><p className={styles.eyebrow}>{t("eyebrow")}</p><h1>Build, Break,<br/><span>Paint!</span></h1><p className={styles.description}>{t("desc")}</p>
        <div className={styles.actions}><button className={styles.primary} onClick={() => user ? window.location.assign("/game") : setMode("login")}>{t("play")}</button><button className={styles.secondary} onClick={() => user ? window.location.assign("/multiplayer") : setMode("login")}>{t("multiplayer")}</button></div>
        {!user && <p className={styles.hint}>{t("hint")}</p>}
      </div>
      <div className={styles.art} aria-hidden="true"><img className={`${styles.blockImg} ${styles.b1}`} src="/logo.svg" alt="" /><img className={`${styles.blockImg} ${styles.b2}`} src="/logo.svg" alt="" /><img className={`${styles.blockImg} ${styles.b3}`} src="/logo.svg" alt="" /><img className={styles.heroImg} src="/hero.svg" alt="" /></div>
    </section>
    {mode && <div className={styles.overlay} onMouseDown={e => { if (e.target === e.currentTarget) setMode(null); }}><section className={styles.modal}>
      <button className={styles.x} onClick={() => setMode(null)}>×</button><h2>{mode === "login" ? t("welcome") : t("create")}</h2><p>{mode === "login" ? t("loginSub") : t("registerSub")}</p>
      <label>{t("username")}<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" /></label>
      <label>{t("password")}<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
      {mode === "register" && <label>{t("confirm")}<input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" /></label>}
      {shownError && <p className={styles.error}>{shownError}</p>}
      <button className={styles.primary} disabled={busy} onClick={submit}>{busy ? t("wait") : mode === "login" ? t("login") : t("register")}</button>
      <button className={styles.google} onClick={() => window.location.assign("/api/auth/google")}>{t("google")}</button>
      <p className={styles.switch}>{mode === "login" ? t("newHere") : t("haveAccount")} <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); setAuthErr(false); }}>{mode === "login" ? t("register") : t("login")}</button></p>
    </section></div>}
    {socialOpen && <SocialHub onClose={() => setSocialOpen(false)} />}
  </main>;
}
