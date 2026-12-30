"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BlockData, Tool, WorldData } from "./types";
import styles from "./Game.module.css";
import { LANGS, useLang, type Lang } from "../../lib/i18n";
import { useUiMode } from "../../lib/ui-mode";
import MobileControls from "./MobileControls";
import type { BlockFace } from "./GameCanvas";
import { useNewYearTheme } from "../../lib/new-year-theme";
import NewYearEffects from "../NewYearEffects";
import BlocksTypePicker from "./BlocksTypePicker";
import type { BlockTypeId } from "./types";
import { getCatalogItem } from "./block-catalog";

const GameCanvas = dynamic(() => import("./GameCanvas"), { ssr: false });
const starterBlocks: BlockData[] = [
  { id: "starter-1", x: 0, y: 0, z: 0, color: "#e9a23b" },
  { id: "starter-2", x: 1, y: 0, z: 0, color: "#4b9bd8" },
  { id: "starter-3", x: 0, y: 1, z: 0, color: "#72b86b" }
];
const palette = ["#ff4d6d", "#ffb703", "#fee440", "#72b86b", "#4b9bd8", "#9b5de5", "#ffffff", "#222222"];

export default function GameClient() {
  const { lang, setLang, t } = useLang();
  const { mode, setMode } = useUiMode();
  const { enabled: newYearEnabled, toggle: toggleNewYear } = useNewYearTheme();
  const [blocks, setBlocks] = useState<BlockData[]>(starterBlocks);
  const [tool, setTool] = useState<Tool>("build");
  const [selectedType, setSelectedType] = useState<BlockTypeId>("block");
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

  // Undo / redo
  const blocksRef = useRef<BlockData[]>(starterBlocks);
  const past = useRef<BlockData[][]>([]);
  const future = useRef<BlockData[][]>([]);
  const update = useCallback((next: BlockData[]) => {
    past.current.push(blocksRef.current);
    if (past.current.length > 100) past.current.shift();
    future.current = [];
    blocksRef.current = next;
    setBlocks(next);
  }, []);
  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(blocksRef.current);
    blocksRef.current = prev;
    setBlocks(prev);
  }, []);
  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(blocksRef.current);
    blocksRef.current = next;
    setBlocks(next);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) return;
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
        else if (k === "y" || (k === "z" && e.shiftKey)) { e.preventDefault(); redo(); }
        return;
      }
      if (e.key === "1") setTool("build");
      else if (e.key === "2") setTool("break");
      else if (e.key === "3") setTool("paint");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const save = useCallback(async (type: "manual" | "auto" | "exit" = "manual") => {
    const payload = {
      name: type === "manual" ? saveName : type === "auto" ? "Auto save" : "Exit save",
      type, world
    };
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
        if (response.status >= 500) setMessage(t("cloudFail"));
        return { success: true, local: true };
      }
      throw new Error(data.error || "Save failed");
    }
    lastSaved.current = JSON.stringify(world);
    if (type === "auto" && data.save?.id) autoSaveId.current = data.save.id;
    setLocalBackup(false);
    return data;
  }, [saveName, world, t]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (JSON.stringify(world) !== lastSaved.current) {
        save("auto").then(() => setMessage(localBackup ? t("deviceSaved") : t("autosaved"))).catch(e => {
          try {
            localStorage.setItem("bbp-local-world", JSON.stringify({ name: "Local backup", world, savedAt: new Date().toISOString() }));
            lastSaved.current = JSON.stringify(world);
            setLocalBackup(true);
            setMessage(t("backupSaved"));
          } catch { setMessage(e.message); }
        });
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [save, world, localBackup, t]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden" && JSON.stringify(world) !== lastSaved.current) {
        const payload = new Blob([JSON.stringify({ name: "Exit save", type: "exit", world })], { type: "application/json" });
        navigator.sendBeacon("/api/saves", payload);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [world]);

  async function refreshSaves() {
    const res = await fetch("/api/saves");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load saves");
    setSaves(data.saves ?? []);
  }
  async function loadSave(id: string) {
    const res = await fetch(`/api/saves/${id}/load`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) return setMessage(data.error || "Load failed");
    update(data.save.world.blocks);
    lastSaved.current = JSON.stringify(data.save.world);
    setPanel("none");
    setMessage(t("loaded"));
  }
  function blockClick(id: string, face: BlockFace) {
    if (tool === "break") update(blocksRef.current.filter(b => b.id !== id));
    if (tool === "paint") update(blocksRef.current.map(b => b.id === id ? { ...b, color: paint } : b));
    if (tool === "build") {
      const target = blocksRef.current.find(b => b.id === id);
      if (!target) return;
      groundClick([target.x + face[0], target.y + face[1], target.z + face[2]]);
    }
  }
  function groundClick([x, y, z]: [number, number, number]) {
    const cur = blocksRef.current;
    if (tool !== "build" || cur.some(b => b.x === x && b.y === y && b.z === z)) return;
    if (cur.length >= 10000) { setMessage(t("limit")); return; }
    update([...cur, { id: crypto.randomUUID(), x, y, z, color: paint, type: selectedType }]);
  }
  function exportWorld() {
    const blob = new Blob([JSON.stringify({ version: 1, blocks }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "bbp-world.json"; a.click(); URL.revokeObjectURL(url);
  }
  async function importWorld(file: File) {
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.version !== 1 || !Array.isArray(parsed.blocks) || parsed.blocks.length > 10000) throw new Error(t("badWorld"));
      const valid = parsed.blocks.every((b: any) => Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.z) && /^#[0-9a-f]{6}$/i.test(b.color));
      if (!valid) throw new Error(t("badBlocks"));
      update(parsed.blocks.map((b: any) => ({ ...b, id: String(b.id || crypto.randomUUID()) })));
      setMessage(t("imported")); setPanel("none");
    } catch (err) { setMessage(err instanceof Error ? err.message : "Import failed."); }
  }

  const toolLabel: Record<Tool, string> = { build: t("build"), break: t("break"), paint: t("paint") };

  return <main className={`${styles.page} ${mode === "mobile" ? styles.mobile : ""} ${newYearEnabled ? styles.newYear : ""}`}>
    {newYearEnabled && <NewYearEffects />}
    <header className={styles.top}><a href="/">{t("back")}</a><span>{message || t("gameHint")}</span><button className={styles.modeButton} onClick={toggleNewYear} aria-pressed={newYearEnabled}>{newYearEnabled ? t("newYearOn") : t("newYearTheme")}</button><button className={styles.modeButton} onClick={() => setMode(mode === "pc" ? "mobile" : "pc")}>{mode === "pc" ? t("mobileMode") : t("pcMode")}</button><button onClick={() => setPanel("menu")}>{t("menu")}</button></header>
    <section className={styles.stage}><GameCanvas blocks={blocks} fov={fov} onBlockClick={blockClick} onGroundClick={groundClick} />{mode === "mobile" && <MobileControls />}</section>
    <nav className={styles.toolbar}>
      {tool === "build" && <BlocksTypePicker selected={selectedType} onSelect={type => { setSelectedType(type); setPaint(getCatalogItem(type).color); }} />}
      {(["build", "break", "paint"] as Tool[]).map(k => <button key={k} className={tool === k ? styles.active : ""} onClick={() => setTool(k)}>{toolLabel[k]}</button>)}
      <button onClick={undo} disabled={past.current.length === 0}>{t("undo")}</button>
      <button onClick={redo} disabled={future.current.length === 0}>{t("redo")}</button>
      {palette.map(c => <button key={c} aria-label={c} onClick={() => setPaint(c)} style={{ background: c, width: 24, height: 24, padding: 0, borderRadius: 6, border: paint === c ? "2px solid #fff" : "1px solid #555" }} />)}
      <label className={styles.color}>{t("color")} <input type="color" value={paint} onChange={e => setPaint(e.target.value)} /></label>
      <span>{t("blocks")}: {blocks.length}/10000</span>
    </nav>
    {panel !== "none" && <div className={styles.backdrop}><section className={styles.dialog}>
      <button className={styles.close} onClick={() => setPanel("none")}>×</button>
      {panel === "menu" && <><h2>{t("gameMenu")}</h2>
        <button onClick={() => setPanel("save")}>{t("save")}</button>
        <button onClick={() => { setPanel("load"); refreshSaves().catch(e => setMessage(e.message)); }}>{t("load")}</button>
        <button onClick={() => { if (window.confirm(t("resetConfirm"))) update(starterBlocks); setPanel("none"); }}>{t("reset")}</button>
        <button onClick={exportWorld}>{t("exportW")}</button>
        <label>{t("importW")}<input type="file" accept="application/json,.json" onChange={e => { const f = e.target.files?.[0]; if (f) importWorld(f); }} /></label>
        <button onClick={() => setPanel("camera")}>{t("cameraBtn")}</button>
        <label>{t("language")} <select value={lang} onChange={e => setLang(e.target.value as Lang)}>{LANGS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}</select></label>
        <button onClick={() => setPanel("none")}>{t("cont")}</button>
        <a href="/multiplayer">{t("multiplayer")}</a><a href="/">{t("title")}</a></>}
      {panel === "save" && <><h2>{t("saveWorld")}</h2><input value={saveName} onChange={e => setSaveName(e.target.value)} placeholder={t("saveName")} /><button onClick={() => save("manual").then(() => { setMessage(t("saved")); setPanel("none"); }).catch(e => setMessage(e.message))}>{t("save")}</button></>}
      {panel === "load" && <><h2>{t("loadWorld")}</h2><button onClick={() => {
        try {
          const backup = JSON.parse(localStorage.getItem("bbp-local-world") || "null");
          if (!backup?.world?.blocks) return setMessage(t("noBackup"));
          update(backup.world.blocks); lastSaved.current = JSON.stringify(backup.world);
          setPanel("none"); setMessage(t("backupLoaded"));
        } catch { setMessage(t("badBackup")); }
      }}>{t("loadBackup")}</button>{saves.length === 0 && <p>{t("noSaves")}</p>}{saves.map(s => <div className={styles.saveRow} key={s.id}><span>{s.name} · {s.type}</span><button onClick={() => loadSave(s.id)}>{t("load")}</button><button onClick={async () => { const r = await fetch(`/api/saves/${s.id}`, { method: "DELETE" }); if (r.ok) refreshSaves(); }}>{t("del")}</button></div>)}</>}
      {panel === "camera" && <><h2>{t("cameraBtn")}</h2><label>{t("fov")}: {fov}° <input type="range" min="45" max="110" value={fov} onChange={e => setFov(Number(e.target.value))} /></label><p>{t("cameraHelp")}</p></>}
    </section></div>}
  </main>;
}
