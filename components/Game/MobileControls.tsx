"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useLang } from "../../lib/i18n";

type Direction = "w" | "a" | "s" | "d";

function emitKey(key: string, type: "keydown" | "keyup") {
  window.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }));
}

export default function MobileControls() {
  const { t } = useLang();
  const joystickRef = useRef<HTMLDivElement>(null);
  const activeDirections = useRef(new Set<Direction>());
  const [stick, setStick] = useState({ x: 0, y: 0 });

  function updateJoystick(event: PointerEvent<HTMLDivElement>) {
    const bounds = joystickRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const radius = Math.min(bounds.width, bounds.height) / 2 - 22;
    const rawX = event.clientX - (bounds.left + bounds.width / 2);
    const rawY = event.clientY - (bounds.top + bounds.height / 2);
    const distance = Math.hypot(rawX, rawY);
    const scale = distance > radius ? radius / distance : 1;
    const x = rawX * scale;
    const y = rawY * scale;
    setStick({ x, y });

    const nextDirections = new Set<Direction>();
    if (Math.abs(x) > radius * 0.24) nextDirections.add(x < 0 ? "a" : "d");
    if (Math.abs(y) > radius * 0.24) nextDirections.add(y < 0 ? "w" : "s");
    for (const direction of activeDirections.current) {
      if (!nextDirections.has(direction)) emitKey(direction, "keyup");
    }
    for (const direction of nextDirections) {
      if (!activeDirections.current.has(direction)) emitKey(direction, "keydown");
    }
    activeDirections.current = nextDirections;
  }

  function releaseJoystick() {
    for (const direction of activeDirections.current) emitKey(direction, "keyup");
    activeDirections.current.clear();
    setStick({ x: 0, y: 0 });
  }

  useEffect(() => () => {
    for (const direction of activeDirections.current) emitKey(direction, "keyup");
  }, []);

  function jumpPress(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    emitKey(" ", "keydown");
  }

  function jumpRelease() {
    emitKey(" ", "keyup");
  }

  return <div className="mobileControls" aria-label={t("gameHint")}>
    <div ref={joystickRef} className="joystick" role="group" aria-label={t("move")}
      onPointerDown={event => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        updateJoystick(event);
      }}
      onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) updateJoystick(event); }}
      onPointerUp={releaseJoystick}
      onPointerCancel={releaseJoystick}
      onLostPointerCapture={releaseJoystick}>
      <span className="joystickThumb" style={{ transform: `translate(calc(-50% + ${stick.x}px), calc(-50% + ${stick.y}px))` }} />
    </div>
    <button type="button" className="jumpButton" aria-label={t("jump")}
      onPointerDown={jumpPress} onPointerUp={jumpRelease} onPointerCancel={jumpRelease}
      onLostPointerCapture={jumpRelease}>↑</button>
  </div>;
}
