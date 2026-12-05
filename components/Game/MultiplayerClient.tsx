"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createBrowserSupabase } from "@/lib/supabase/client";
import type { RemotePlayer } from "./GameCanvas";
import type { BlockData, Tool, WorldData } from "./types";
import styles from "./Game.module.css";
import { LangSelect, useI18n } from "@/lib/i18n";

const GameCanvas = dynamic(() => import("./GameCanvas"), { ssr: false });

const MAX_BLOCKS = 2000;
const VOTE_SECONDS = 30;
const COLORS = ["#e63946", "#2a9d8f", "#e9c46a", "#8d5cf6", "#f4a261", "#3a86ff", "#ff6bd6", "#6fd36b"];
const starterBlocks: BlockData[] = [
  { id: "starter-1", x: 0, y: 0, z: 0, color: "#e9a23b" },
  { id: "starter-2", x: 1, y: 0, z: 0, color: "#4b9bd8" },
  { id: "starter-3", x: 0, y: 1, z: 0, color: "#72b86b" }
];

type ChatMessage = { id: string; username: string; text: string; sentAt: string; system?: boolean };
type RoomSave = { id: string; name: string; at: string; by: string; world: WorldData };
type Vote = { id: string; kind: "save" | "load"; by: string; byName: string; name: string; world: WorldData; yes: string[]; no: string[]; deadline: number };
type Op = { kind: "add"; block: BlockData } | { kind: "remove"; id: string } | { kind: "paint"; id: string; color: string };

const pack = (blocks: BlockData[]) => blocks.map(b => [b.id, b.x, b.y, b.z, b.color]);
const unpack = (rows: unknown): BlockData[] => Array.isArray(rows)
  ? rows.slice(0, MAX_BLOCKS).map((r: any) => ({ id: String(r[0]), x: Number(r[1]), y: Number(r[2]), z: Number(r[3]), color: String(r[4]) }))
  : [];
const slotKey = (room: string) => `bbp-room-saves:${room}`;
const readSaves = (room: string): RoomSave[] => { try { return JSON.parse(localStorage.getItem(slotKey(room)) || "[]"); } catch { return []; } };

export default function MultiplayerClient() {
  const { t } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;
  const myId = useRef("");
  if (!myId.current) myId.current = typeof crypto !== "undefined" ? crypto.randomUUID() : String(Math.random());
  const [username, setUsername] = useState("Player");
  const [room, setRoom] = useState("public-lobby");
  const [roomDraft, setRoomDraft] = useState("public-lobby");
  const [blocks, setBlocks] = useState<BlockData[]>(starterBlocks);
  const [tool, setTool] = useState<Tool>("build");
  const [paint, setPaint] = useState("#ff4d6d");
  const [players, setPlayers] = useState<Array<{ id: string; username: string; color: string }>>([]);
  const [remote, setRemote] = useState<RemotePlayer[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [connection, setConnection] = useState<"connecting" | "online" | "notConfigured" | string>("connecting");
  const [vote, setVote] = useState<Vote | null>(null);
  const [saves, setSaves] = useState<RoomSave[]>([]);
  const [showLoad, setShowLoad] = useState(false);
  const [now, setNow] = useState(Date.now());
  const channelRef = useRef<RealtimeChannel | null>(null);
  const remoteRef = useRef(new Map<string, RemotePlayer>());
  const blocksRef = useRef(blocks);
  const playersRef = useRef(players);
  const voteRef = useRef<Vote | null>(null);
  const usernameRef = useRef(username);
  const color = useMemo(() => COLORS[[...myId.current].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length], []);
  const chatEnd = useRef<HTMLDivElement>(null);
  const roomRef = useRef(room);
  roomRef.current = room;
  blocksRef.current = blocks; playersRef.current = players; voteRef.current = vote; usernameRef.current = username;

  const say = useCallback((text: string, system = false, name = "") => {
    setMessages(old => [...old, { id: crypto.randomUUID(), username: name, text, sentAt: new Date().toISOString(), system }].slice(-100));
  }, []);

  useEffect(() => {
    fetch("/api/auth/session").then(r => r.json()).then(d => {
      if (d.user) setUsername(d.user.username || d.user.email?.split("@")[0] || "Player");
    }).catch(() => {});
  }, []);
  useEffect(() => { setSaves(readSaves(room)); }, [room]);
  useEffect(() => { chatEnd.current?.scrollIntoView({ block: "end" }); }, [messages]);
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 500); return () => window.clearInterval(t); }, []);

  const send = useCallback((event: string, payload: unknown) => {
    void channelRef.current?.send({ type: "broadcast", event, payload });
  }, []);

  const applyOp = useCallback((op: Op) => {
    setBlocks(old => {
      if (op.kind === "add") {
        if (old.length >= MAX_BLOCKS || old.some(b => b.x === op.block.x && b.y === op.block.y && b.z === op.block.z)) return old;
        return [...old, op.block];
      }
      if (op.kind === "remove") return old.filter(b => b.id !== op.id);
      return old.map(b => b.id === op.id ? { ...b, color: op.color } : b);
    });
  }, []);

  // Count of eligible voters = players currently in the room.
  const finishVote = useCallback((v: Vote, passed: boolean) => {
    setVote(null);
    if (!passed) { say(tRef.current("voteFailed", { kind: tRef.current(v.kind === "save" ? "kindSave" : "kindLoad") }), true); return; }
    if (v.kind === "save") {
      const entry: RoomSave = { id: v.id, name: v.name, at: new Date().toISOString(), by: v.byName, world: v.world };
      const list = [entry, ...readSaves(roomRef.current)].slice(0, 5);
      try { localStorage.setItem(slotKey(roomRef.current), JSON.stringify(list)); } catch { /* storage full */ }
      setSaves(list);
      say(tRef.current("worldSavedAs", { what: v.name }), true);
      if (v.by === myId.current) {
        fetch("/api/saves", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: `[${roomRef.current}] ${v.name}`.slice(0, 50), type: "manual", world: v.world }) }).catch(() => {});
      }
    } else {
      setBlocks(v.world.blocks);
      say(tRef.current("worldLoadedAs", { what: v.name }), true);
    }
  }, [say]);
  const evaluate = useCallback((v: Vote) => {
    const eligible = Math.max(1, playersRef.current.length);
    if (v.yes.length * 2 > eligible) return finishVote(v, true);
    if (v.no.length * 2 >= eligible) return finishVote(v, false);
    setVote(v);
  }, [finishVote]);

  useEffect(() => { if (vote && now > vote.deadline) finishVote(vote, false); }, [now, vote, finishVote]);

  useEffect(() => {
    let supabase;
    try { supabase = createBrowserSupabase(); }
    catch { setConnection("notConfigured"); return; }
    remoteRef.current.clear(); setRemote([]); setBlocks(starterBlocks); setVote(null);
    const channel = supabase.channel(`world:${room}`, { config: { presence: { key: myId.current }, broadcast: { self: false } } });
    channelRef.current = channel;
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState<{ username: string; color: string }>();
      const list = Object.entries(state).map(([key, v]) => ({ id: key, username: v[0]?.username ?? "Player", color: v[0]?.color ?? "#fff" }));
      setPlayers(list);
      for (const id of [...remoteRef.current.keys()]) if (!state[id]) remoteRef.current.delete(id);
      setRemote([...remoteRef.current.values()]);
    });
    channel.on("presence", { event: "join" }, ({ key, newPresences }) => {
      if (key !== myId.current) say(tRef.current("joined", { name: (newPresences[0] as any)?.username ?? tRef.current("player") }), true);
    });
    channel.on("presence", { event: "leave" }, ({ key, leftPresences }) => {
      if (key !== myId.current) say(tRef.current("left", { name: (leftPresences[0] as any)?.username ?? tRef.current("player") }), true);
    });
    channel.on("broadcast", { event: "chat" }, ({ payload }) => setMessages(old => [...old, payload as ChatMessage].slice(-100)));
    channel.on("broadcast", { event: "op" }, ({ payload }) => applyOp(payload as Op));
    channel.on("broadcast", { event: "pos" }, ({ payload }) => {
      const p = payload as RemotePlayer;
      if (p.id === myId.current) return;
      remoteRef.current.set(p.id, p);
    });
    channel.on("broadcast", { event: "sync-req" }, ({ payload }) => {
      // The player with the smallest id answers, so a new player gets exactly one copy.
      const others = playersRef.current.map(p => p.id).filter(id => id !== (payload as any).from).sort();
      if (others[0] === myId.current) send("sync", { to: (payload as any).from, blocks: pack(blocksRef.current) });
    });
    channel.on("broadcast", { event: "sync" }, ({ payload }) => {
      if ((payload as any).to === myId.current) setBlocks(unpack((payload as any).blocks));
    });
    channel.on("broadcast", { event: "vote-start" }, ({ payload }) => {
      const v = payload as Vote;
      if (voteRef.current) return;
      say(tRef.current("proposedBy", { name: v.byName, kind: tRef.current(v.kind === "save" ? "kindSave" : "kindLoad") }), true);
      evaluate(v);
    });
    channel.on("broadcast", { event: "vote-cast" }, ({ payload }) => {
      const { id, voter, yes } = payload as { id: string; voter: string; yes: boolean };
      const v = voteRef.current;
      if (!v || v.id !== id || v.yes.includes(voter) || v.no.includes(voter)) return;
      evaluate(yes ? { ...v, yes: [...v.yes, voter] } : { ...v, no: [...v.no, voter] });
    });
    channel.subscribe(async status => {
      setConnection(status === "SUBSCRIBED" ? "online" : status);
      if (status === "SUBSCRIBED") {
        await channel.track({ username: usernameRef.current, color });
        send("sync-req", { from: myId.current });
      }
    });
    const flush = window.setInterval(() => setRemote([...remoteRef.current.values()]), 100);
    return () => { window.clearInterval(flush); void supabase.removeChannel(channel); channelRef.current = null; };
  }, [room, username, applyOp, evaluate, say, send, color]);

  const onMove = useCallback((x: number, y: number, z: number, ry: number) => {
    send("pos", { id: myId.current, username: usernameRef.current, color, x, y, z, ry });
  }, [send, color]);

  function blockClick(id: string) {
    if (tool === "break") { applyOp({ kind: "remove", id }); send("op", { kind: "remove", id }); }
    if (tool === "paint") { applyOp({ kind: "paint", id, color: paint }); send("op", { kind: "paint", id, color: paint }); }
  }
  function groundClick([x, y, z]: [number, number, number]) {
    if (tool !== "build") return;
    const block = { id: crypto.randomUUID(), x, y, z, color: paint };
    if (blocksRef.current.length >= MAX_BLOCKS) return say(t("blockLimit", { n: MAX_BLOCKS }), true);
    applyOp({ kind: "add", block }); send("op", { kind: "add", block });
  }

  function chat() {
    const text = draft.trim().slice(0, 250);
    if (!text) return;
    const filtered = text.replace(/\b(fuck|shit|bitch|địt|đụ|lồn|cặc)\b/gi, "***");
    const message: ChatMessage = { id: crypto.randomUUID(), username, text: filtered, sentAt: new Date().toISOString() };
    setMessages(old => [...old, message].slice(-100));
    send("chat", message);
    setDraft("");
  }

  function propose(kind: "save" | "load", world: WorldData, name: string) {
    if (voteRef.current) return say(t("voteBusy"), true);
    const v: Vote = { id: crypto.randomUUID(), kind, by: myId.current, byName: username, name, world, yes: [myId.current], no: [], deadline: Date.now() + VOTE_SECONDS * 1000 };
    send("vote-start", v);
    say(t("youProposed", { kind: t(kind === "save" ? "kindSave" : "kindLoad") }), true);
    evaluate(v);
  }
  function cast(yes: boolean) {
    const v = voteRef.current; if (!v || v.yes.includes(myId.current) || v.no.includes(myId.current)) return;
    send("vote-cast", { id: v.id, voter: myId.current, yes });
    evaluate(yes ? { ...v, yes: [...v.yes, myId.current] } : { ...v, no: [...v.no, myId.current] });
  }
  const voted = vote && (vote.yes.includes(myId.current) || vote.no.includes(myId.current));

  return <main className={styles.multiPage}>
    <header className={styles.top}><a href="/game">{t("solo")}</a><h1>{t("mpTitle")}</h1><span>{connection === "connecting" || connection === "online" || connection === "notConfigured" ? t(connection) : connection} · {room}</span><LangSelect className={styles.langSel} /><a href="/">{t("titleLink")}</a></header>
    <div className={styles.mpBody}>
      <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
        <section className={styles.stage}>
          <GameCanvas blocks={blocks} shirt={color} remotePlayers={remote} onPlayerMove={onMove} onBlockClick={blockClick} onGroundClick={groundClick} />
        </section>
        <nav className={styles.toolbar}>
          {(["build", "break", "paint"] as Tool[]).map(k => <button key={k} className={tool === k ? styles.active : ""} onClick={() => setTool(k)}>{t(k)}</button>)}
          <label className={styles.color}>{t("color")} <input type="color" value={paint} onChange={e => setPaint(e.target.value)} /></label>
        </nav>
      </div>
      <aside className={styles.mpSide}>
        <div className={styles.mpBlock}>
          <h3>{t("room")}</h3>
          <div className={styles.chatInput} style={{ marginTop: 0 }}>
            <input value={roomDraft} onChange={e => setRoomDraft(e.target.value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32))} onKeyDown={e => { if (e.key === "Enter") setRoom(roomDraft || "public-lobby"); }} aria-label={t("roomName")} />
            <button onClick={() => setRoom(roomDraft || "public-lobby")}>{t("join")}</button>
          </div>
        </div>
        <div className={styles.mpBlock}>
          <h3>{t("players", { n: players.length })}</h3>
          <div className={styles.players}>{players.map(p => <span className={styles.chip} key={p.id}><i style={{ background: p.color }} />{p.username}{p.id === myId.current ? t("you") : ""}</span>)}</div>
        </div>
        <div className={styles.mpBlock}>
          <h3>{t("worldVote")}</h3>
          <div className={styles.actionsRow}>
            <button className={styles.panelBtn} disabled={!!vote} onClick={() => propose("save", { version: 1, blocks }, `Save ${new Date().toLocaleTimeString()}`)}>{t("voteSave")}</button>
            <button className={styles.panelBtn} disabled={!!vote} onClick={() => { setSaves(readSaves(room)); setShowLoad(s => !s); }}>{t("voteLoad")}</button>
          </div>
          {showLoad && <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
            {saves.length === 0 && <span>{t("noRoomSaves")}</span>}
            {saves.map(s => <div className={styles.saveRow} key={s.id}><span>{s.name}</span><button className={styles.panelBtn} disabled={!!vote} onClick={() => { setShowLoad(false); propose("load", s.world, s.name); }}>{t("load")}</button></div>)}
          </div>}
        </div>
        {vote && <div className={styles.vote}>
          <p>{t("voteWants", { name: vote.byName, kind: t(vote.kind === "save" ? "kindSave" : "kindLoad"), what: vote.name })}</p>
          <p>{t("voteCounts", { y: vote.yes.length, n: vote.no.length, s: Math.max(0, Math.ceil((vote.deadline - now) / 1000)) })}</p>
          <div className={styles.actionsRow}>
            <button className={`${styles.panelBtn} ${styles.yes}`} disabled={!!voted} onClick={() => cast(true)}>{t("yes")}</button>
            <button className={`${styles.panelBtn} ${styles.no}`} disabled={!!voted} onClick={() => cast(false)}>{t("no")}</button>
          </div>
        </div>}
        <div className={styles.chat}>
          <h3>{t("chat")}</h3>
          <div className={styles.chatMessages}>
            {messages.map(m => m.system ? <p className={styles.sys} key={m.id}>* {m.text}</p> : <p key={m.id}><b>{m.username}:</b> {m.text}</p>)}
            <div ref={chatEnd} />
          </div>
          <div className={styles.chatInput}>
            <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter") chat(); }} placeholder={t("say")} aria-label={t("chatMsg")} />
            <button onClick={chat}>{t("send")}</button>
          </div>
        </div>
      </aside>
    </div>
  </main>;
}
