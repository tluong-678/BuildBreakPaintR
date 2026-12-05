"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BlockData, Tool, WorldData } from "./types";
import styles from "./Game.module.css";
import { LangSelect, useI18n } from "@/lib/i18n";

const GameCanvas = dynamic(() => import("./GameCanvas"), { ssr: false });
const starterBlocks: BlockData[] = [
  { id: "starter-1", x: 0, y: 0, z: 0, color: "#e9a23b" },
  { id: "starter-2", x: 1, y: 0, z: 0, color: "#4b9bd8" },
  { id: "starter-3", x: 0, y: 1, z: 0, color: "#72b86b" }
];

export default function GameClient() {
  const { t } = useI18n();
  const [blocks, setBlocks] = useState<BlockData[]>(starterBlocks);
  const [tool, setTool] = useState<Tool>("build");
  const [paint, setPaint] = useState("#ff4d6d");
  const [saveName, setSaveName] = useState("My world");
  const [panel, setPanel] = useState<"none" | "menu" | "save" | "load" | "camera">("none");
  const [saves, setSaves] = useState<Array<{id:string;name:string;type:string;created_at:string}>>([]);
  const [message, setMessage] = useState("");
  const [fov, setFov] = useState(55);
  const lastSaved = useRef("");
  const autoSaveId = useRef<string | null>(null);
  const [localBackup, setLocalBackup] = useState(false);
  const world = useMemo<WorldData>(() => ({ version: 1, blocks }), [blocks]);

  const save = useCallback(async (type: "manual" | "auto" | "exit" = "manual") => {
    const payload = {
      name: type === "manual" ? saveName : type === "auto" ? "Auto save" : "Exit save",
      type, world
    };
    // Keep one cloud autosave row instead of creating a new row every 30 seconds.
    const response = type === "auto" && autoSaveId.current
      ? await fetch(`/api/saves/${autoSaveId.current}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
        })
      : await fetch("/api/saves", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
        });
    const data = await response.json();
    if (!response.ok) {
      if ((response.status === 401 || response.status >= 500) && typeof window !== "undefined") {
        localStorage.setItem("bbp-local-world", JSON.stringify({ name: saveName, world, savedAt: new Date().toISOString() }));
        lastSaved.current = JSON.stringify(world);
        setLocalBackup(true);
        if (response.status >= 500) setMessage(t("cloudDown"));
        return { success: true, local: true };
      }
      throw new Error(data.error || t("saveFailed"));
    }
    lastSaved.current = JSON.stringify(world);
    if (type === "auto" && data.save?.id) autoSaveId.current = data.save.id;
    setLocalBackup(false);
    return data;
  }, [saveName, world, t]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (JSON.stringify(world) !== lastSaved.current) {
        save("auto").then(() => setMessage(localBackup ? t("savedDevice") : t("autoSaved"))).catch(e => {
          try {
            localStorage.setItem("bbp-local-world", JSON.stringify({ name: "Local backup", world, savedAt: new Date().toISOString() }));
            lastSaved.current = JSON.stringify(world);
            setLocalBackup(true);
            setMessage(t("backupDevice"));
          } catch { setMessage(e.message); }
        });
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [save, world]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden" && JSON.stringify(world) !== lastSaved.current) {
        const payload = new Blob([JSON.stringify({
          name: "Exit save", type: "exit", world
        })], { type: "application/json" });
        navigator.sendBeacon("/api/saves", payload);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [world]);

  async function refreshSaves() {
    const res = await fetch("/api/saves");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("loadSavesFailed"));
    setSaves(data.saves ?? []);
  }
  async function loadSave(id: string) {
    const res = await fetch(`/api/saves/${id}/load`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) return setMessage(data.error || t("loadFailed"));
    setBlocks(data.save.world.blocks);
    lastSaved.current = JSON.stringify(data.save.world);
    setPanel("none");
    setMessage(t("worldLoaded"));
  }
  function blockClick(id: string) {
    if (tool === "break") setBlocks(old => old.filter(b => b.id !== id));
    if (tool === "paint") setBlocks(old => old.map(b => b.id === id ? { ...b, color: paint } : b));
  }
  function groundClick([x, y, z]: [number, number, number]) {
    if (tool !== "build" || blocks.some(b => b.x === x && b.y === y && b.z === z)) return;
    setBlocks(old => {
      if (old.length >= 10000) { setMessage(t("blockLimit", { n: "10,000" })); return old; }
      return [...old, { id: crypto.randomUUID(), x, y, z, color: paint }];
    });
  }

  return <main className={styles.page}>
    <header className={styles.top}><a href="/">{t("back")}</a><span>{message || t("moveHelp")}</span><LangSelect className={styles.langSel} /><button onClick={() => setPanel("menu")}>{t("menu")}</button></header>
    <section className={styles.stage}><GameCanvas blocks={blocks} fov={fov} onBlockClick={blockClick} onGroundClick={groundClick} /></section>
    <nav className={styles.toolbar}>
      {(["build", "break", "paint"] as Tool[]).map(k => <button key={k} className={tool === k ? styles.active : ""} onClick={() => setTool(k)}>{t(k)}</button>)}
      <label className={styles.color}>{t("color")} <input type="color" value={paint} onChange={e => setPaint(e.target.value)} /></label>
    </nav>
    {panel !== "none" && <div className={styles.backdrop}><section className={styles.dialog}>
      <button className={styles.close} onClick={() => setPanel("none")}>×</button>
      {panel === "menu" && <><h2>{t("gameMenu")}</h2><button onClick={() => setPanel("save")}>{t("save")}</button><button onClick={() => { setPanel("load"); refreshSaves().catch(e => setMessage(e.message)); }}>{t("load")}</button><button onClick={() => { if (window.confirm(t("resetConfirm"))) setBlocks(starterBlocks); setPanel("none"); }}>{t("reset")}</button><button onClick={() => {
        const blob = new Blob([JSON.stringify({ version: 1, blocks }, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob); const a = document.createElement("a");
        a.href = url; a.download = "bbp-world.json"; a.click(); URL.revokeObjectURL(url);
      }}>{t("exportWorld")}</button><label>{t("importWorld")}<input type="file" accept="application/json,.json" onChange={async e => {
        const file = e.target.files?.[0]; if (!file) return;
        try { const parsed = JSON.parse(await file.text());
          if (parsed.version !== 1 || !Array.isArray(parsed.blocks) || parsed.blocks.length > 10000) throw new Error(t("badWorldFile"));
          const valid = parsed.blocks.every((b:any) => Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.z) && /^#[0-9a-f]{6}$/i.test(b.color));
          if (!valid) throw new Error(t("badBlocks"));
          setBlocks(parsed.blocks.map((b:any) => ({...b, id: String(b.id || crypto.randomUUID()) })));
          setMessage(t("imported")); setPanel("none");
        } catch(err) { setMessage(err instanceof Error ? err.message : t("importFailed")); }
      }} /></label><button onClick={() => setPanel("camera")}>{t("cameraSetting")}</button><button onClick={() => setPanel("none")}>{t("continue")}</button><a href="/multiplayer">{t("multiplayer")}</a><a href="/">{t("titleLink")}</a></>}
      {panel === "save" && <><h2>{t("saveWorld")}</h2><input value={saveName} onChange={e => setSaveName(e.target.value)} placeholder={t("saveName")} /><button onClick={() => save("manual").then(() => { setMessage(t("saved")); setPanel("none"); }).catch(e => setMessage(e.message))}>{t("save")}</button></>}
      {panel === "load" && <><h2>{t("loadWorld")}</h2><button onClick={() => {
        try {
          const backup = JSON.parse(localStorage.getItem("bbp-local-world") || "null");
          if (!backup?.world?.blocks) return setMessage(t("noBackup"));
          setBlocks(backup.world.blocks); lastSaved.current = JSON.stringify(backup.world);
          setPanel("none"); setMessage(t("backupLoaded"));
        } catch { setMessage(t("backupInvalid")); }
      }}>{t("loadDevice")}</button>{saves.length === 0 && <p>{t("noCloud")}</p>}{saves.map(s => <div className={styles.saveRow} key={s.id}><span>{s.name} · {s.type}</span><button onClick={() => loadSave(s.id)}>{t("load")}</button><button onClick={async () => { const r = await fetch(`/api/saves/${s.id}`, { method: "DELETE" }); if (r.ok) refreshSaves(); }}>{t("del")}</button></div>)}</>}
      {panel === "camera" && <><h2>{t("cameraSetting")}</h2><label>{t("fov", { n: fov })} <input type="range" min="45" max="110" value={fov} onChange={e => setFov(Number(e.target.value))} /></label><p>{t("camHelp")}</p></>}
    </section></div>}
  </main>;
}
