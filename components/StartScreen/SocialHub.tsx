"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLang } from "../../lib/i18n";
import { createBrowserSupabase } from "../../lib/supabase/client";
import styles from "./SocialHub.module.css";

type Friend = { id: string; friendId: string; username: string };
type Message = {
  id: string;
  peerId: string;
  peerName: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  isMine: boolean;
};
type Payload = { friends?: Friend[]; requests?: Friend[]; outgoing?: Friend[]; messages?: Message[]; error?: string };
type Presence = { username?: string; room?: string };

export default function SocialHub({ onClose }: { onClose: () => void }) {
  const { t } = useLang();
  const [tab, setTab] = useState<"friends" | "inbox">("friends");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<Friend[]>([]);
  const [outgoing, setOutgoing] = useState<Friend[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [presence, setPresence] = useState<Record<string, Presence>>({});
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);
  const [friendName, setFriendName] = useState("");
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const [friendResponse, messageResponse] = await Promise.all([fetch("/api/friends"), fetch("/api/messages")]);
    const friendData = await friendResponse.json() as Payload;
    const messageData = await messageResponse.json() as Payload;
    if (!friendResponse.ok || !messageResponse.ok) {
      throw new Error(friendData.error || messageData.error || t("privateMessageError"));
    }
    setFriends(friendData.friends ?? []);
    setRequests(friendData.requests ?? []);
    setOutgoing(friendData.outgoing ?? []);
    setMessages(messageData.messages ?? []);
  }, [t]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        await refresh();
        if (active) setError("");
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : t("friendError"));
      }
    };
    void load();
    const timer = window.setInterval(() => { void load(); }, 12000);
    return () => { active = false; window.clearInterval(timer); };
  }, [refresh, t]);

  useEffect(() => {
    let active = true;
    let channel: ReturnType<ReturnType<typeof createBrowserSupabase>["channel"]> | null = null;
    const connect = async () => {
      try {
        const response = await fetch("/api/auth/session");
        const data = await response.json() as { user?: { id?: string } };
        if (!active || !data.user?.id) return;
        const signedInUserId = data.user.id;
        const supabase = createBrowserSupabase();
        channel = supabase.channel("bbp-online", { config: { presence: { key: signedInUserId } } });
        const update = () => {
          const online: Record<string, Presence> = {};
          for (const [id, entries] of Object.entries(channel?.presenceState<Presence>() ?? {})) {
            if (id !== signedInUserId && entries[0]) online[id] = entries[0];
          }
          setPresence(online);
        };
        channel.on("presence", { event: "sync" }, update);
        channel.subscribe(status => { if (status === "SUBSCRIBED") update(); });
      } catch {
        if (active) setPresence({});
      }
    };
    void connect();
    return () => {
      active = false;
      if (channel) void createBrowserSupabase().removeChannel(channel);
    };
  }, []);

  const unread = messages.filter(message => !message.isMine && !message.readAt).length;
  const conversations = useMemo(() => {
    const latest = new Map<string, Message>();
    for (const message of messages) latest.set(message.peerId, message);
    return [...latest.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [messages]);

  async function mutate(url: string, method: string, body: object, success: string) {
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await response.json() as Payload;
      if (!response.ok) throw new Error(data.error || t("friendError"));
      setNotice(success);
      setError("");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("friendError"));
    }
  }

  async function openConversation(friendId: string, name: string) {
    setSelected({ id: friendId, name });
    setTab("inbox");
    const hasUnread = messages.some(message => message.peerId === friendId && !message.isMine && !message.readAt);
    if (hasUnread) {
      await fetch("/api/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendId })
      });
      await refresh();
    }
  }

  async function sendMessage() {
    if (!selected || !draft.trim()) return;
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendId: selected.id, text: draft.trim() })
      });
      const data = await response.json() as Payload;
      if (!response.ok) throw new Error(data.error || t("privateMessageError"));
      setDraft("");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("privateMessageError"));
    }
  }

  return <div className={styles.scrim} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className={styles.panel} aria-label={t("socialHub")}>
      <header className={styles.header}>
        <h2>{t("socialHub")}</h2>
        <button type="button" className={styles.close} onClick={onClose} aria-label={t("close")}>×</button>
      </header>
      <nav className={styles.tabs}>
        <button type="button" className={tab === "friends" ? styles.active : ""} onClick={() => setTab("friends")}>{t("friends")}</button>
        <button type="button" className={tab === "inbox" ? styles.active : ""} onClick={() => setTab("inbox")}>{t("inbox")}{unread ? ` (${unread})` : ""}</button>
      </nav>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      {tab === "friends" ? <div className={styles.content}>
        <form className={styles.addForm} onSubmit={event => {
          event.preventDefault();
          void mutate("/api/friends", "POST", { username: friendName }, t("friendAdded"));
          setFriendName("");
        }}>
          <input value={friendName} onChange={event => setFriendName(event.target.value.slice(0, 20))}
            placeholder={t("friendName")} aria-label={t("friendName")} />
          <button type="submit">{t("addFriend")}</button>
        </form>
        <h3>{t("friends")}</h3>
        {!friends.length && <p>{t("noFriends")}</p>}
        {friends.map(friend => <article className={styles.row} key={friend.id}>
          <div><b>{friend.username}</b><small>{t("friendTag")} · {presence[friend.friendId] ? t("online") : t("offline")}</small></div>
          <div className={styles.actions}>
            {presence[friend.friendId]?.room && <button type="button" onClick={() => window.location.assign(`/multiplayer?room=${encodeURIComponent(presence[friend.friendId].room!)}`)}>{t("joinFriend")}</button>}
            <button type="button" onClick={() => void openConversation(friend.friendId, friend.username)}>{t("chatPrivately")}</button>
            <button type="button" onClick={() => void mutate("/api/friends", "DELETE", { friendshipId: friend.id }, t("friendRemoved"))}>{t("removeFriend")}</button>
          </div>
        </article>)}
        <h3>{t("friendRequests")}</h3>
        {!requests.length && <p>{t("noRequests")}</p>}
        {requests.map(friend => <article className={styles.row} key={friend.id}>
          <b>{friend.username}</b>
          <div className={styles.actions}>
            <button type="button" onClick={() => void mutate("/api/friends", "POST", { action: "accept", friendshipId: friend.id }, t("friendAccepted"))}>{t("accept")}</button>
            <button type="button" onClick={() => void mutate("/api/friends", "DELETE", { friendshipId: friend.id }, t("decline"))}>{t("decline")}</button>
          </div>
        </article>)}
        {outgoing.map(friend => <article className={styles.row} key={friend.id}><b>{friend.username}</b><small>{t("requestSent")}</small></article>)}
      </div> : <div className={styles.inbox}>
        <div className={styles.conversations}>
          {!conversations.length && <p>{t("inboxEmpty")}</p>}
          {conversations.map(message => <button type="button" key={message.peerId}
            className={selected?.id === message.peerId ? styles.conversationActive : ""}
            onClick={() => void openConversation(message.peerId, message.peerName)}>
            <b>{message.peerName}</b><span>{message.body}</span>
          </button>)}
        </div>
        {selected && <>
          <h3>{selected.name}</h3>
          <div className={styles.messages}>
            {messages.filter(message => message.peerId === selected.id).map(message =>
              <p className={message.isMine ? styles.own : styles.incoming} key={message.id}>{message.body}</p>
            )}
          </div>
          <form className={styles.sendForm} onSubmit={event => { event.preventDefault(); void sendMessage(); }}>
            <input value={draft} maxLength={1000} onChange={event => setDraft(event.target.value)} placeholder={t("privateMessagePlaceholder")} />
            <button type="submit">{t("send")}</button>
          </form>
        </>}
      </div>}
    </section>
  </div>;
}
