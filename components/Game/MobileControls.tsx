"use client";

import type { PointerEvent } from "react";

const directions = [
  { key: "w", label: "↑", className: "up" },
  { key: "a", label: "←", className: "left" },
  { key: "s", label: "↓", className: "down" },
  { key: "d", label: "→", className: "right" }
];

function emitKey(key: string, type: "keydown" | "keyup") {
  window.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }));
}

export default function MobileControls() {
  function bind(key: string) {
    return {
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        emitKey(key, "keydown");
      },
      onPointerUp: () => emitKey(key, "keyup"),
      onPointerCancel: () => emitKey(key, "keyup"),
      onLostPointerCapture: () => emitKey(key, "keyup")
    };
  }

  return <div className="mobileControls" aria-label="Touch movement controls">
    <div className="dpad">
      {directions.map(direction => <button key={direction.key} type="button" className={direction.className}
        aria-label={`Move ${direction.key}`} {...bind(direction.key)}>{direction.label}</button>)}
    </div>
    <button type="button" className="jumpButton" aria-label="Jump" {...bind(" ")}>Jump</button>
  </div>;
}
