"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createBrowserSupabase } from "@/lib/supabase/client";
import type { BlockFace, RemotePlayer } from "./GameCanvas";
import type { BlockData, Tool, WorldData } from "./types";
import styles from "./Game.module.css";
import { useLang } from "../../lib/i18n";
import { useUiMode } from "../../lib/ui-mode";
import MobileControls from "./MobileControls";
import { useNewYearTheme } from "../../lib/new-year-theme";
import NewYearEffects from "../NewYearEffects";
import BlocksTypePicker from "./BlocksTypePicker";
import type { BlockTypeId } from "./types";
import { getCatalogItem, normalizeBlockType } from "./block-catalog";

const GameCanvas = dynamic(() => import("./GameCanvas"), { ssr: false });

const MAX_BLOCKS = 2000;
const VOTE_SECONDS = 30;
const DEFAULT_ROOM = "public-lobby";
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
type Friendship = { id: string; friendId: string; username: string; status: string };
type FriendPresence = { username: string; room: string };
type PrivateMessage = {
  id: string;
  peerId: string;
  peerName: string;
  senderId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  isMine: boolean;
};

const pack = (blocks: BlockData[]) => blocks.map(b => [b.id, b.x, b.y, b.z, b.color, b.type ?? null]);
const unpack = (rows: unknown): BlockData[] => Array.isArray(rows)
  ? rows.slice(0, MAX_BLOCKS).map((r: any) => ({
    id: String(r[0]), x: Number(r[1]), y: Number(r[2]), z: Number(r[3]), color: String(r[4]),
    type: normalizeBlockType(r[5])
  }))
  : [];
const slotKey = (room: string) => `bbp-room-saves:${room}`;
const readSaves = (room: string): RoomSave[] => { try { return JSON.parse(localStorage.getItem(slotKey(room)) || "[]"); } catch { return []; } };
const normalizeRoom = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 32) || DEFAULT_ROOM;

export default function MultiplayerClient() {
  const { t } = useLang();
  const { mode, setMode } = useUiMode();
  const { enabled: newYearEnabled, toggle: toggleNewYear } = useNewYearTheme();
  const myId = useRef("");
  if (!myId.current) myId.current = typeof crypto !== "undefined" ? crypto.randomUUID() : String(Math.random());
  const [username, setUsername] = useState("Player");
  const [userId, setUserId] = useState<string | null>(null);
  const [room, setRoom] = useState(DEFAULT_ROOM);
  const [roomDraft, setRoomDraft] = useState(DEFAULT_ROOM);
  const [blocks, setBlocks] = useState<BlockData[]>(starterBlocks);
  const [tool, setTool] = useState<Tool>("build");
  const [selectedType, setSelectedType] = useState<BlockTypeId>("block");
  const [paint, setPaint] = useState("#ff4d6d");
  const [players, setPlayers] = useState<Array<{ id: string; username: string; color: string }>>([]);
  const [remote, setRemote] = useState<RemotePlayer[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [connection, setConnection] = useState("Connecting…");
  const [vote, setVote] = useState<Vote | null>(null);
  const [saves, setSaves] = useState<RoomSave[]>([]);
  const [showLoad, setShowLoad] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [friendRequests, setFriendRequests] = useState<Friendship[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<Friendship[]>([]);
  const [friendDraft, setFriendDraft] = useState("");
  const [friendNotice, setFriendNotice] = useState("");
  const [onlineFriends, setOnlineFriends] = useState<Record<string, FriendPresence>>({});
  const [mobilePanel, setMobilePanel] = useState<"friends" | "players" | "world" | "chat" | "inbox" | "howToPlay" | null>("friends");
  const [isLandscape, setIsLandscape] = useState(false);
  const [privateMessages, setPrivateMessages] = useState<PrivateMessage[]>([]);
  const [selectedFriend, setSelectedFriend] = useState<{ id: string; username: string } | null>(null);
  const [privateDraft, setPrivateDraft] = useState("");
  const [privateError, setPrivateError] = useState("");
  const [privateNotification, setPrivateNotification] = useState<PrivateMessage | null>(null);
  const privateMessagesEnd = useRef<HTMLDivElement>(null);
  const privateFetchInitialized = useRef(false);
  const knownPrivateMessageIds = useRef(new Set<string>());
  const [isRoomLinkCopied, setIsRoomLinkCopied] = useState(false);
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

  useEffect(() => {
    const query = window.matchMedia("(orientation: landscape) and (max-height: 900px)");
    const updateOrientation = () => {
      setIsLandscape(query.matches);
      if (mode === "mobile") setMobilePanel(query.matches ? null : "friends");
    };
    updateOrientation();
    query.addEventListener("change", updateOrientation);
    return () => query.removeEventListener("change", updateOrientation);
  }, [mode]);

  const say = useCallback((text: string, system = false, name = "") => {
    setMessages(old => [...old, { id: crypto.randomUUID(), username: name, text, sentAt: new Date().toISOString(), system }].slice(-100));
  }, []);

  const refreshPrivateMessages = useCallback(async () => {
    if (!userId) return;
    try {
      const response = await fetch("/api/messages");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("privateMessageError"));
      const nextMessages = (data.messages ?? []) as PrivateMessage[];
      if (privateFetchInitialized.current) {
        const newIncoming = nextMessages.find(message =>
          !message.isMine && !knownPrivateMessageIds.current.has(message.id)
        );
        if (newIncoming && selectedFriend?.id !== newIncoming.peerId) setPrivateNotification(newIncoming);
      } else {
        privateFetchInitialized.current = true;
      }
      knownPrivateMessageIds.current = new Set(nextMessages.map(message => message.id));
      setPrivateMessages(nextMessages);
      if (selectedFriend && nextMessages.some(message =>
        message.peerId === selectedFriend.id && !message.isMine && !message.readAt
      )) {
        void markPrivateConversationRead(selectedFriend.id);
      }
      setPrivateError("");
    } catch (error) {
      setPrivateError(error instanceof Error ? error.message : t("privateMessageError"));
    }
  }, [userId, selectedFriend, t]);

  useEffect(() => {
    const invitedRoom = new URLSearchParams(window.location.search).get("room");
    if (invitedRoom) {
      const nextRoom = normalizeRoom(invitedRoom);
      setRoom(nextRoom);
      setRoomDraft(nextRoom);
    }
  }, []);
  useEffect(() => {
    fetch("/api/auth/session").then(r => r.json()).then(d => {
      if (d.user) {
        setUsername(d.user.username || d.user.email?.split("@")[0] || "Player");
        setUserId(d.user.id);
      }
    }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!userId) return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/friends");
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load friends.");
        if (active) {
          setFriends(data.friends ?? []);
          setFriendRequests(data.requests ?? []);
          setOutgoingRequests(data.outgoing ?? []);
        }
      } catch (error) {
        if (active) setFriendNotice(error instanceof Error ? error.message : t("friendError"));
      }
    };
    void refresh();
    return () => { active = false; };
  }, [userId, t]);
  useEffect(() => {
    if (!userId) { setOnlineFriends({}); return; }
    let supabase;
    try { supabase = createBrowserSupabase(); }
    catch { return; }
    const channel = supabase.channel("bbp-online", {
      config: { presence: { key: userId } }
    });
    const updatePresence = () => {
      const state = channel.presenceState<FriendPresence>();
      const online: Record<string, FriendPresence> = {};
      for (const [id, presence] of Object.entries(state)) {
        if (id !== userId && presence[0]) online[id] = presence[0];
      }
      setOnlineFriends(online);
    };
    channel.on("presence", { event: "sync" }, updatePresence);
    channel.subscribe(async status => {
      if (status === "SUBSCRIBED") {
        await channel.track({ username, room });
        updatePresence();
      }
    });
    return () => { void supabase.removeChannel(channel); };
  }, [userId, username, room]);
  useEffect(() => {
    if (!userId) return;
    void refreshPrivateMessages();
    const timer = window.setInterval(() => { void refreshPrivateMessages(); }, 4000);
    return () => window.clearInterval(timer);
  }, [userId, refreshPrivateMessages]);
  useEffect(() => { setSaves(readSaves(room)); }, [room]);
  useEffect(() => { chatEnd.current?.scrollIntoView({ block: "end" }); }, [messages]);
  useEffect(() => { privateMessagesEnd.current?.scrollIntoView({ block: "end" }); }, [privateMessages, selectedFriend]);
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 500); return () => window.clearInterval(t); }, []);

  const send = useCallback((event: string, payload: unknown) => {
    void channelRef.current?.send({ type: "broadcast", event, payload });
  }, []);

  function joinRoom(value: string) {
    const nextRoom = normalizeRoom(value);
    setRoom(nextRoom);
    setRoomDraft(nextRoom);
    const url = new URL(window.location.href);
    if (nextRoom === DEFAULT_ROOM) url.searchParams.delete("room");
    else url.searchParams.set("room", nextRoom);
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }

  async function copyRoomLink() {
    const url = new URL(window.location.href);
    url.searchParams.set("room", room);
    try {
      await navigator.clipboard.writeText(url.toString());
      setIsRoomLinkCopied(true);
      window.setTimeout(() => setIsRoomLinkCopied(false), 2000);
    } catch { setFriendNotice(t("friendError")); }
  }

  async function refreshFriends() {
    const response = await fetch("/api/friends");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load friends.");
    setFriends(data.friends ?? []);
    setFriendRequests(data.requests ?? []);
    setOutgoingRequests(data.outgoing ?? []);
  }

  async function markPrivateConversationRead(friendId: string) {
    try {
      const response = await fetch("/api/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendId })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("privateMessageError"));
      setPrivateMessages(old => old.map(message =>
        message.peerId === friendId && !message.isMine && !message.readAt
          ? { ...message, readAt: new Date().toISOString() }
          : message
      ));
    } catch (error) {
      setPrivateError(error instanceof Error ? error.message : t("privateMessageError"));
    }
  }

  function openPrivateChat(friendId: string, friendName: string) {
    setSelectedFriend({ id: friendId, username: friendName });
    setMobilePanel("inbox");
    setPrivateNotification(null);
    void markPrivateConversationRead(friendId);
  }

  async function sendPrivateMessage() {
    if (!selectedFriend || !privateDraft.trim()) return;
    const text = privateDraft.trim();
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendId: selectedFriend.id, text })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("privateMessageError"));
      setPrivateDraft("");
      setPrivateError("");
      await refreshPrivateMessages();
    } catch (error) {
      setPrivateError(error instanceof Error ? error.message : t("privateMessageError"));
    }
  }

  async function sendFriendRequestFor(username: string) {
    if (!userId) { setFriendNotice(t("friendsLogin")); return; }
    try {
      const response = await fetch("/api/friends", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username })
      });
      if (!response.ok) {
        const data = await response.json();
        setFriendNotice(data.error || t("friendError"));
        return;
      }
      setFriendDraft("");
      setFriendNotice(t("friendAdded"));
      await refreshFriends();
    } catch (error) {
      setFriendNotice(error instanceof Error ? error.message : t("friendError"));
    }
  }

  async function sendFriendRequest() {
    await sendFriendRequestFor(friendDraft);
  }

  async function updateFriendship(friendshipId: string, action: "accept" | "remove") {
    try {
      const response = await fetch("/api/friends", {
        method: action === "accept" ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "accept" ? { action, friendshipId } : { friendshipId })
      });
      if (!response.ok) {
        const data = await response.json();
        setFriendNotice(data.error || t("friendError"));
        return;
      }
      setFriendNotice(t(action === "accept" ? "friendAccepted" : "friendRemoved"));
      await refreshFriends();
    } catch (error) {
      setFriendNotice(error instanceof Error ? error.message : t("friendError"));
    }
  }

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
    if (!passed) { say(`Vote to ${v.kind} failed.`, true); return; }
    if (v.kind === "save") {
      const entry: RoomSave = { id: v.id, name: v.name, at: new Date().toISOString(), by: v.byName, world: v.world };
      const list = [entry, ...readSaves(roomRef.current)].slice(0, 5);
      try { localStorage.setItem(slotKey(roomRef.current), JSON.stringify(list)); } catch { /* storage full */ }
      setSaves(list);
      say(`World saved: "${v.name}".`, true);
      if (v.by === myId.current) {
        fetch("/api/saves", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: `[${roomRef.current}] ${v.name}`.slice(0, 50), type: "manual", world: v.world }) }).catch(() => {});
      }
    } else {
      setBlocks(v.world.blocks);
      say(`World loaded: "${v.name}".`, true);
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
    catch { setConnection("Supabase not configured"); return; }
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
      if (key !== myId.current) say(`${(newPresences[0] as any)?.username ?? "Player"} joined.`, true);
    });
    channel.on("presence", { event: "leave" }, ({ key, leftPresences }) => {
      if (key !== myId.current) say(`${(leftPresences[0] as any)?.username ?? "Player"} left.`, true);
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
      say(`${v.byName} proposed to ${v.kind} the world.`, true);
      evaluate(v);
    });
    channel.on("broadcast", { event: "vote-cast" }, ({ payload }) => {
      const { id, voter, yes } = payload as { id: string; voter: string; yes: boolean };
      const v = voteRef.current;
      if (!v || v.id !== id || v.yes.includes(voter) || v.no.includes(voter)) return;
      evaluate(yes ? { ...v, yes: [...v.yes, voter] } : { ...v, no: [...v.no, voter] });
    });
    channel.subscribe(async status => {
      setConnection(status === "SUBSCRIBED" ? "Online" : status);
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

  function placeBlock(x: number, y: number, z: number) {
    if (tool !== "build") return;
    if (blocksRef.current.length >= MAX_BLOCKS) return say(`Block limit reached (${MAX_BLOCKS}).`, true);
    if (blocksRef.current.some(block => block.x === x && block.y === y && block.z === z)) return;
    const block = { id: crypto.randomUUID(), x, y, z, color: paint, type: selectedType };
    applyOp({ kind: "add", block });
    send("op", { kind: "add", block });
  }
  function blockClick(id: string, face: BlockFace) {
    if (tool === "break") { applyOp({ kind: "remove", id }); send("op", { kind: "remove", id }); }
    if (tool === "paint") { applyOp({ kind: "paint", id, color: paint }); send("op", { kind: "paint", id, color: paint }); }
    if (tool === "build") {
      const target = blocksRef.current.find(block => block.id === id);
      if (!target) return;
      placeBlock(target.x + face[0], target.y + face[1], target.z + face[2]);
    }
  }
  function groundClick([x, y, z]: [number, number, number]) {
    placeBlock(x, y, z);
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
    if (voteRef.current) return say("A vote is already running.", true);
    const v: Vote = { id: crypto.randomUUID(), kind, by: myId.current, byName: username, name, world, yes: [myId.current], no: [], deadline: Date.now() + VOTE_SECONDS * 1000 };
    send("vote-start", v);
    say(`You proposed to ${kind} the world.`, true);
    evaluate(v);
  }
  function cast(yes: boolean) {
    const v = voteRef.current; if (!v || v.yes.includes(myId.current) || v.no.includes(myId.current)) return;
    send("vote-cast", { id: v.id, voter: myId.current, yes });
    evaluate(yes ? { ...v, yes: [...v.yes, myId.current] } : { ...v, no: [...v.no, myId.current] });
  }
  const voted = vote && (vote.yes.includes(myId.current) || vote.no.includes(myId.current));
  const unreadPrivateCount = privateMessages.filter(message => !message.isMine && !message.readAt).length;

  const isMobile = mode === "mobile";
  const showPanel = (panel: typeof mobilePanel) => !isMobile || mobilePanel === panel;
  const mobilePanels = [
    { id: "chat" as const, icon: "▤", label: t("chat") },
    { id: "players" as const, icon: "♟", label: t("players") },
    { id: "howToPlay" as const, icon: "?", label: t("howToPlay") },
    { id: "friends" as const, icon: "♥", label: t("friends") },
    { id: "inbox" as const, icon: "✉", label: t("inbox") },
    { id: "world" as const, icon: "▦", label: t("worldVote") }
  ];
  const requestRoom = (value: string) => {
    const next = normalizeRoom(value);
    setRoomDraft(next);
    joinRoom(next);
  };
  const friendArea = <div className={styles.mpBlock}>
    <h3>{t("friends")}</h3>
    {!userId ? <p>{t("friendsLogin")}</p> : <>
      <div className={styles.chatInput} style={{ marginTop: 0 }}>
        <input value={friendDraft} onChange={e => setFriendDraft(e.target.value.slice(0, 20))}
          onKeyDown={e => { if (e.key === "Enter") void sendFriendRequest(); }}
          placeholder={t("friendName")} aria-label={t("friendName")} />
        <button onClick={() => void sendFriendRequest()}>{t("addFriend")}</button>
      </div>
      {friendNotice && <p className={styles.friendNotice} role="status">{friendNotice}</p>}
      <div className={styles.friendList}>
        {friends.length === 0 && <p>{t("noFriends")}</p>}
        {friends.map(friend => {
          const presence = onlineFriends[friend.friendId];
          return <div className={styles.friendRow} key={friend.id}>
              <span><b>{friend.username}</b><small>{t("friendTag")} · {presence ? `${t("online")} · ${t("friendInRoom")}: ${presence.room}` : t("offline")}</small></span>
            <div className={styles.actionsRow}>
              {presence && <button className={styles.panelBtn} onClick={() => requestRoom(presence.room)}>{t("joinFriend")}</button>}
                <button className={styles.panelBtn} onClick={() => openPrivateChat(friend.friendId, friend.username)}>{t("chatPrivately")}</button>
              <button className={styles.panelBtn} onClick={() => void updateFriendship(friend.id, "remove")}>{t("removeFriend")}</button>
            </div>
          </div>;
        })}
      </div>
      <h3>{t("friendRequests")}</h3>
      {friendRequests.length === 0 && <p>{t("noRequests")}</p>}
      {friendRequests.map(request => <div className={styles.friendRow} key={request.id}>
        <b>{request.username}</b><div className={styles.actionsRow}>
          <button className={styles.panelBtn} onClick={() => void updateFriendship(request.id, "accept")}>{t("accept")}</button>
          <button className={styles.panelBtn} onClick={() => void updateFriendship(request.id, "remove")}>{t("decline")}</button>
        </div>
      </div>)}
      {outgoingRequests.map(request => <div className={styles.friendRow} key={request.id}>
        <span><b>{request.username}</b><small>{t("requestSent")}</small></span>
        <button className={styles.panelBtn} onClick={() => void updateFriendship(request.id, "remove")}>{t("decline")}</button>
      </div>)}
    </>}
  </div>;

  return <main className={`${styles.multiPage} ${isMobile ? styles.mobile : ""} ${newYearEnabled ? styles.newYear : ""}`}>
    {newYearEnabled && <NewYearEffects />}
    <header className={styles.top}>
      <a href="/game">← Solo</a><h1>{t("multiplayer")}</h1>
      <span>{connection} · {t("room")}: {room}</span>
      {isMobile && <small className={styles.orientationLabel}>{t(isLandscape ? "landscapeMode" : "portraitMode")}</small>}
      <button className={styles.modeButton} onClick={toggleNewYear} aria-pressed={newYearEnabled}>{newYearEnabled ? t("newYearOn") : t("newYearTheme")}</button>
      <button className={styles.modeButton} onClick={() => setMode(isMobile ? "pc" : "mobile")}>{isMobile ? t("pcMode") : t("mobileMode")}</button>
      <a href="/">Title</a>
    </header>
    <div className={styles.mpBody}>
      <div className={styles.gameColumn}>
        <section className={styles.stage}>
          <GameCanvas blocks={blocks} shirt={color} remotePlayers={remote} onPlayerMove={onMove} onBlockClick={blockClick} onGroundClick={groundClick} />
          {isMobile && <MobileControls />}
        </section>
        <nav className={styles.toolbar}>
          {tool === "build" && <BlocksTypePicker selected={selectedType} onSelect={type => { setSelectedType(type); setPaint(getCatalogItem(type).color); }} />}
          {(["build", "break", "paint"] as Tool[]).map(toolName => <button key={toolName} className={tool === toolName ? styles.active : ""} onClick={() => setTool(toolName)}>{t(toolName)}</button>)}
          <label className={styles.color}>{t("color")} <input type="color" value={paint} onChange={e => setPaint(e.target.value)} /></label>
        </nav>
      </div>
      {isMobile && <nav className={styles.mobileTabs} aria-label="Multiplayer panels">
        {mobilePanels.map(panel => <button type="button" key={panel.id} aria-label={panel.label} title={panel.label}
          className={mobilePanel === panel.id ? styles.active : ""}
          onClick={() => setMobilePanel(old => old === panel.id ? null : panel.id)}>
          <span className={styles.tabIcon} aria-hidden="true">{panel.icon}</span>
          <span className={styles.tabLabel}>{panel.id === "inbox" && unreadPrivateCount ? `${panel.label} (${unreadPrivateCount})` : panel.label}</span>
        </button>)}
      </nav>}
      <aside className={`${styles.mpSide} ${isMobile && mobilePanel ? styles.mpSideOpen : ""}`}>
        {showPanel("friends") && <>
          <div className={styles.mpBlock}>
            <h3>{t("room")}</h3>
            <div className={styles.chatInput} style={{ marginTop: 0 }}>
              <input value={roomDraft} onChange={e => setRoomDraft(e.target.value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32))}
                onKeyDown={e => { if (e.key === "Enter") requestRoom(roomDraft); }} aria-label={t("room")} />
              <button onClick={() => requestRoom(roomDraft)}>{t("joinRoom")}</button>
            </div>
            <button className={styles.panelBtn} onClick={() => void copyRoomLink()}>{isRoomLinkCopied ? t("roomCopied") : t("copyRoom")}</button>
          </div>
          {friendArea}
        </>}
        {showPanel("players") && <div className={styles.mpBlock}>
          <h3>{t("players")} ({players.length})</h3>
          <div className={styles.players}>{players.map(p => {
            const existingFriend = friends.some(friend => friend.username.toLowerCase() === p.username.toLowerCase());
            const requestPending = outgoingRequests.some(friend => friend.username.toLowerCase() === p.username.toLowerCase());
            return <span className={styles.playerRow} key={p.id}>
              <span className={styles.chip}><i style={{ background: p.color }} />{p.username}{p.id === myId.current ? ` (${t("you")})` : ""}</span>
              {existingFriend && <small>{t("friendTag")}</small>}
              {requestPending && <small>{t("requestSent")}</small>}
              {p.id !== myId.current && userId && !existingFriend && !requestPending &&
                <button className={styles.panelBtn} onClick={() => void sendFriendRequestFor(p.username)}>{t("addFriend")}</button>}
            </span>;
          })}</div>
        </div>}
        {showPanel("world") && <>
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
            <p><b>{vote.byName}</b> wants to <b>{vote.kind}</b> "{vote.name}"</p>
            <p>Yes {vote.yes.length} · No {vote.no.length} · {Math.max(0, Math.ceil((vote.deadline - now) / 1000))}s</p>
            <div className={styles.actionsRow}>
              <button className={`${styles.panelBtn} ${styles.yes}`} disabled={!!voted} onClick={() => cast(true)}>Yes</button>
              <button className={`${styles.panelBtn} ${styles.no}`} disabled={!!voted} onClick={() => cast(false)}>No</button>
            </div>
          </div>}
        </>}
        {showPanel("chat") && <div className={styles.chat}>
          <h3>{t("chat")}</h3>
          <div className={styles.chatMessages}>
            {messages.map(m => m.system ? <p className={styles.sys} key={m.id}>* {m.text}</p> : <p key={m.id}><b>{m.username}:</b> {m.text}</p>)}
            <div ref={chatEnd} />
          </div>
          <div className={styles.chatInput}>
            <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter") chat(); }} placeholder={t("chatPlaceholder")} aria-label={t("chat")} />
            <button onClick={chat}>{t("send")}</button>
          </div>
        </div>}
        {showPanel("inbox") && <div className={styles.privateInbox}>
          <h3>{t("inbox")}{unreadPrivateCount ? ` · ${unreadPrivateCount}` : ""}</h3>
          {privateError && <p className={styles.friendNotice} role="alert">{privateError}</p>}
          {(() => {
            const conversations = new Map<string, PrivateMessage>();
            for (const message of privateMessages) conversations.set(message.peerId, message);
            return <>
              <div className={styles.inboxList}>
                {conversations.size === 0 && <p>{t("inboxEmpty")}</p>}
                {[...conversations.values()].reverse().map(message => {
                  const unread = privateMessages.filter(item => item.peerId === message.peerId && !item.isMine && !item.readAt).length;
                  return <button key={message.peerId}
                    className={`${styles.conversationRow} ${selectedFriend?.id === message.peerId ? styles.conversationActive : ""}`}
                    onClick={() => openPrivateChat(message.peerId, message.peerName)}>
                    <b>{message.peerName}{unread ? ` · ${unread}` : ""}</b>
                    <span>{message.isMine ? `${t("you")}: ` : ""}{message.body}</span>
                  </button>;
                })}
              </div>
              {selectedFriend && <>
                <h3>{selectedFriend.username}</h3>
                <div className={styles.privateMessages}>
                  {privateMessages.filter(message => message.peerId === selectedFriend.id).map(message =>
                    <p className={message.isMine ? styles.ownMessage : styles.incomingMessage} key={message.id}>
                      <b>{message.isMine ? t("you") : message.peerName}:</b> {message.body}
                    </p>
                  )}
                  <div ref={privateMessagesEnd} />
                </div>
                <div className={styles.chatInput}>
                  <input value={privateDraft} maxLength={1000} onChange={event => setPrivateDraft(event.target.value)}
                    onKeyDown={event => { if (event.key === "Enter") void sendPrivateMessage(); }}
                    placeholder={t("privateMessagePlaceholder")} aria-label={t("privateMessagePlaceholder")} />
                  <button onClick={() => void sendPrivateMessage()}>{t("send")}</button>
                </div>
              </>}
            </>;
          })()}
        </div>}
        {showPanel("howToPlay") && <div className={`${styles.mpBlock} ${styles.howToPlay}`}>
          <h3>{t("howToPlay")}</h3>
          <p>{t("howToPlayHelp")}</p>
        </div>}
      </aside>
    </div>
    {privateNotification && <button className={styles.privateToast} onClick={() => openPrivateChat(privateNotification.peerId, privateNotification.peerName)}>
      <b>{t("newPrivateMessage")} {privateNotification.peerName}</b>
      <span>{privateNotification.body}</span>
      <span>{t("inbox")}</span>
    </button>}
  </main>;
}
