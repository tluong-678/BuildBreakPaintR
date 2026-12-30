"use client";

import styles from "./NewYearEffects.module.css";

const fireworks = [
  { x: "13%", y: "23%", delay: "0s", color: "gold" },
  { x: "82%", y: "18%", delay: "1.1s", color: "pink" },
  { x: "67%", y: "40%", delay: "2.2s", color: "blue" },
  { x: "32%", y: "54%", delay: "3.4s", color: "gold" },
  { x: "92%", y: "68%", delay: "4.6s", color: "pink" },
  { x: "7%", y: "77%", delay: "5.5s", color: "blue" }
];

const confetti = Array.from({ length: 24 }, (_, index) => ({
  left: `${(index * 43 + 7) % 100}%`,
  delay: `${(index % 12) * -0.8}s`,
  duration: `${7 + (index % 5)}s`,
  color: ["gold", "pink", "blue", "green"][index % 4]
}));

export default function NewYearEffects() {
  return <div className={styles.effects} aria-hidden="true">
    {fireworks.map((firework, index) => <i
      className={`${styles.firework} ${styles[firework.color]}`}
      key={`firework-${index}`}
      style={{ left: firework.x, top: firework.y, animationDelay: firework.delay }}
    />)}
    {confetti.map((piece, index) => <i
      className={`${styles.confetti} ${styles[piece.color]}`}
      key={`confetti-${index}`}
      style={{ left: piece.left, animationDelay: piece.delay, animationDuration: piece.duration }}
    />)}
    <span className={styles.banner}>HAPPY NEW YEAR!</span>
  </div>;
}
