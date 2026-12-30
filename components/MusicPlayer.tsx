"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "../lib/i18n";
import styles from "./MusicPlayer.module.css";

const tracks = [
  { id: "pixel-sunrise", title: "songSunrise", bpm: 112, melody: [76, 79, 83, 79, 81, 79, 76, null, 76, 79, 83, 88, 86, 83, 79, null], bass: [48, 55, 53, 60] },
  { id: "snowy-night", title: "songSnowyNight", bpm: 92, melody: [72, 79, 76, 79, 74, 81, 77, null, 72, 79, 76, 84, 81, 79, 76, null], bass: [48, 53, 55, 50] },
  { id: "firework-dance", title: "songFireworkDance", bpm: 124, melody: [79, 83, 86, 91, 89, 86, 83, null, 81, 84, 88, 93, 91, 88, 84, null], bass: [43, 50, 48, 55] },
  { id: "little-adventure", title: "songLittleAdventure", bpm: 104, melody: [72, 76, 79, 84, 83, 79, 76, null, 74, 77, 81, 86, 84, 81, 77, null], bass: [48, 55, 50, 57] },
  { id: "neon-galaxy", title: "songNeonGalaxy", bpm: 132, melody: [79, 86, 83, 91, 88, 83, 86, 95, 93, 88, 84, 91, 86, 83, 79, null], bass: [43, 50, 55, 52] }
] as const;

type TrackId = (typeof tracks)[number]["id"];

function midiToHz(note: number) {
  return 440 * 2 ** ((note - 69) / 12);
}

export default function MusicPlayer() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<TrackId | null>(null);
  const [volume, setVolume] = useState(0.16);
  const [error, setError] = useState("");
  const audioRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);
  const trackRef = useRef<(typeof tracks)[number] | null>(null);
  const stepRef = useRef(0);
  const nodesRef = useRef(new Set<OscillatorNode>());

  const stop = useCallback(() => {
    isPlayingRef.current = false;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    for (const node of nodesRef.current) {
      try { node.stop(); } catch {}
    }
    nodesRef.current.clear();
    setPlaying(false);
  }, []);

  const playNote = useCallback((note: number, duration: number, waveform: OscillatorType, when: number) => {
    const context = audioRef.current;
    const master = masterRef.current;
    if (!context || !master) return;

    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(midiToHz(note), when);
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.exponentialRampToValueAtTime(waveform === "square" ? 0.11 : 0.07, when + 0.018);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.04, duration * 0.82));
    oscillator.connect(envelope);
    envelope.connect(master);
    nodesRef.current.add(oscillator);
    oscillator.onended = () => {
      nodesRef.current.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(when);
    oscillator.stop(when + duration);
  }, []);

  const playKick = useCallback((when: number) => {
    const context = audioRef.current;
    const master = masterRef.current;
    if (!context || !master) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(145, when);
    oscillator.frequency.exponentialRampToValueAtTime(42, when + 0.13);
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.exponentialRampToValueAtTime(0.2, when + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + 0.15);
    oscillator.connect(envelope);
    envelope.connect(master);
    nodesRef.current.add(oscillator);
    oscillator.onended = () => {
      nodesRef.current.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(when);
    oscillator.stop(when + 0.16);
  }, []);

  const start = useCallback(async (trackId: TrackId) => {
    const track = tracks.find(candidate => candidate.id === trackId);
    if (!track) return;
    stop();
    try {
      const context = audioRef.current ?? new AudioContext();
      audioRef.current = context;
      if (!masterRef.current) {
        const master = context.createGain();
        master.gain.value = volume;
        master.connect(context.destination);
        masterRef.current = master;
      }
      await context.resume();
      const master = masterRef.current;
      if (!master) return;
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(volume, context.currentTime, 0.04);
      trackRef.current = track;
      stepRef.current = 0;
      isPlayingRef.current = true;
      setSelectedTrack(track.id);
      setPlaying(true);
      setError("");

      const stepSeconds = 60 / track.bpm / 2;
      const tick = () => {
        const activeTrack = trackRef.current;
        const activeContext = audioRef.current;
        if (!isPlayingRef.current || !activeTrack || !activeContext) return;
        const step = stepRef.current % activeTrack.melody.length;
        const when = activeContext.currentTime + 0.025;
        const melodyNote = activeTrack.melody[step];
        if (melodyNote !== null) playNote(melodyNote, stepSeconds, "square", when);
        if (step % 4 === 0) {
          const bassNote = activeTrack.bass[Math.floor(step / 4) % activeTrack.bass.length];
          playNote(bassNote, stepSeconds * 3.5, "triangle", when);
        }
        if (activeTrack.id === "neon-galaxy") {
          const harmony = [67, 71, 74, 69][Math.floor(step / 4) % 4];
          playNote(harmony, stepSeconds * 1.8, "sawtooth", when);
          if (step % 4 === 0) playKick(when);
          if (step % 2 === 1) playNote(91, 0.045, "sine", when);
        }
        stepRef.current += 1;
        timerRef.current = window.setTimeout(tick, stepSeconds * 1000);
      };
      tick();
    } catch {
      stop();
      setError(t("musicUnavailable"));
    }
  }, [playKick, playNote, stop, t, volume]);

  useEffect(() => {
    if (masterRef.current && audioRef.current) {
      masterRef.current.gain.setTargetAtTime(volume, audioRef.current.currentTime, 0.04);
    }
  }, [volume]);

  useEffect(() => () => {
    isPlayingRef.current = false;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    for (const node of nodesRef.current) {
      try { node.stop(); } catch {}
    }
    void audioRef.current?.close();
  }, []);

  const currentTrack = tracks.find(track => track.id === selectedTrack);

  return <div className={styles.player}>
    {open && <section className={styles.panel} aria-label={t("music")}>
      <header><strong>{t("music")}</strong><button type="button" className={styles.close} onClick={() => setOpen(false)} aria-label={t("closeMusic")}>×</button></header>
      <p className={styles.status} aria-live="polite">
        {playing && currentTrack ? `${t("nowPlaying")}: ${t(currentTrack.title)}` : t("chooseSong")}
      </p>
      <div className={styles.trackList}>
        {tracks.map(track => <button type="button" key={track.id}
          className={`${styles.track} ${selectedTrack === track.id ? styles.selected : ""}`}
          onClick={() => void start(track.id)}>
          <span>{t(track.title)}</span><span>{playing && selectedTrack === track.id ? "♫" : "▶"}</span>
        </button>)}
      </div>
      <label className={styles.volume}>{t("volume")}<input aria-label={t("volume")} type="range" min="0" max="0.4" step="0.01"
        value={volume} onChange={event => setVolume(Number(event.target.value))} /></label>
      <button type="button" className={styles.stop} onClick={stop} disabled={!playing}>{t("stopSong")}</button>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>}
    <button type="button" className={`${styles.openButton} ${playing ? styles.isPlaying : ""}`}
      onClick={() => setOpen(value => !value)} aria-expanded={open} aria-label={t("music")}
      title={t("music")}>
      <span aria-hidden="true">{playing ? "♫" : "♪"}</span>
      <span>{t("music")}</span>
    </button>
  </div>;
}
