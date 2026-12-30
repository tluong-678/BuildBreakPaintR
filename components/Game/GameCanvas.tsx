"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Grid, Html, OrbitControls } from "@react-three/drei";
import type { BlockData, BlockTypeId } from "./types";
import { getCatalogItem } from "./block-catalog";

export type BlockFace = [number, number, number];

type ItemPart = {
  shape: "box" | "cylinder" | "sphere" | "rock";
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
  opacity?: number;
};

function itemParts(type: BlockTypeId): ItemPart[] {
  const box = (position: ItemPart["position"], size: ItemPart["size"], color?: string): ItemPart => ({ shape: "box", position, size, color });
  const cylinder = (position: ItemPart["position"], size: ItemPart["size"], color?: string): ItemPart => ({ shape: "cylinder", position, size, color });
  switch (type) {
    case "glassCup": return [cylinder([0, -0.02, 0], [0.35, 0.62, 0.35]), cylinder([0, 0.18, 0], [0.27, 0.16, 0.27], "#55bce0")];
    case "steelCup": return [cylinder([0, -0.02, 0], [0.38, 0.62, 0.38], "#aebac6"), cylinder([0, 0.2, 0], [0.28, 0.05, 0.28], "#e5edf1")];
    case "chair": return [box([0, 0.03, 0], [0.72, 0.12, 0.68]), box([0, 0.38, -0.27], [0.72, 0.66, 0.12]), ...[[-0.27, -0.25], [0.27, -0.25], [-0.27, 0.25], [0.27, 0.25]].map(([x, z]) => box([x, -0.27, z], [0.12, 0.48, 0.12]))];
    case "table": return [box([0, 0.25, 0], [0.92, 0.12, 0.82]), ...[[-0.36, -0.31], [0.36, -0.31], [-0.36, 0.31], [0.36, 0.31]].map(([x, z]) => box([x, -0.19, z], [0.12, 0.74, 0.12]))];
    case "lamp": return [cylinder([0, -0.32, 0], [0.42, 0.12, 0.42], "#7b669e"), cylinder([0, 0, 0], [0.07, 0.58, 0.07], "#d3b451"), box([0, 0.34, 0], [0.48, 0.28, 0.48], "#ffe388")];
    case "bed": return [box([0, -0.13, 0], [0.88, 0.3, 0.88], "#75452e"), box([0, 0.06, 0], [0.84, 0.14, 0.82]), box([0, 0.15, -0.27], [0.5, 0.12, 0.25], "#f2eee1")];
    case "plantPot": return [cylinder([0, -0.22, 0], [0.38, 0.35, 0.38], "#b65f47"), cylinder([0, -0.02, 0], [0.4, 0.08, 0.4], "#dc8b56"), box([0, 0.25, 0], [0.13, 0.52, 0.13], "#438b48"), box([0.17, 0.32, 0], [0.28, 0.13, 0.13], "#5eb75c"), box([-0.16, 0.18, 0.08], [0.25, 0.13, 0.13], "#5eb75c")];
    case "waterForCup": return [cylinder([0, 0, 0], [0.28, 0.1, 0.28], "#69c8ec")];
    case "pencil": return [cylinder([0, 0, 0], [0.13, 0.84, 0.13], "#f1cf48"), cylinder([0, -0.43, 0], [0.14, 0.08, 0.14], "#db7e61"), cylinder([0, 0.43, 0], [0.13, 0.11, 0.13], "#e98eaa")];
    case "book": return [box([0, 0, 0], [0.68, 0.16, 0.86], "#c84f58"), box([0.03, 0.09, 0], [0.56, 0.04, 0.75], "#f5e6c6")];
    case "notebook": return [box([0, 0, 0], [0.72, 0.12, 0.9], "#4d83ce"), box([0, 0.07, 0], [0.62, 0.025, 0.78], "#fff3d4"), ...[-0.2, 0, 0.2].map(z => box([0, 0.09, z], [0.49, 0.01, 0.012], "#6ba8e8"))];
    case "ruler": return [box([0, 0, 0], [0.94, 0.08, 0.22], "#edcf69"), ...[-0.32, -0.12, 0.08, 0.28].map(x => box([x, 0.045, 0.02], [0.025, 0.015, 0.12], "#654927"))];
    case "eraser": return [box([0, 0, 0], [0.58, 0.24, 0.38], "#ee91b0"), box([0, 0.13, 0], [0.58, 0.04, 0.38], "#f7e8d5")];
    case "backpack": return [box([0, 0, 0], [0.68, 0.72, 0.4], "#4a70b5"), box([0, -0.2, 0.22], [0.52, 0.32, 0.14], "#d17a46"), box([0, 0.37, 0], [0.36, 0.12, 0.32], "#e1b54d")];
    case "globe": return [{ shape: "sphere", position: [0, 0, 0], size: [0.72, 0.72, 0.72], color: "#4b9bd8" }, cylinder([0, -0.42, 0], [0.45, 0.1, 0.45], "#a87545")];
    case "grass": return [box([0, -0.38, 0], [0.9, 0.18, 0.9], "#6b9f4f"), ...[[-0.2, 0], [0.1, -0.2], [0.21, 0.18], [-0.1, 0.22]].map(([x, z]) => box([x, -0.05, z], [0.11, 0.58, 0.11], "#55ac58"))];
    case "flower": return [cylinder([0, -0.19, 0], [0.09, 0.42, 0.09], "#438f4a"), box([0.1, -0.18, 0], [0.22, 0.08, 0.12], "#6bc267"), box([0, 0.22, 0], [0.16, 0.16, 0.16], "#ffd35c"), ...[[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].map(([x, z]) => box([x, 0.22, z], [0.16, 0.13, 0.16], "#ee75a9"))];
    case "tree": return [cylinder([0, -0.2, 0], [0.2, 0.58, 0.2], "#87532d"), box([0, 0.25, 0], [0.65, 0.56, 0.65], "#4f9d55"), box([0, 0.48, 0], [0.4, 0.34, 0.4], "#65b95e")];
    case "rock": return [{ shape: "rock", position: [0, 0, 0], size: [0.78, 0.58, 0.72] }];
    case "water": return [box([0, -0.31, 0], [0.92, 0.3, 0.92], "#398dcc"), box([0, -0.14, 0], [0.84, 0.035, 0.84], "#79d6ef")];
    case "log": return [cylinder([0, 0, 0], [0.5, 0.72, 0.5], "#85512e"), cylinder([0, 0.38, 0], [0.4, 0.035, 0.4], "#d19a5a")];
    default: return [box([0, 0, 0], [1, 1, 1])];
  }
}

const pixelTextureCache = new Map<BlockTypeId, THREE.CanvasTexture>();

function getPixelTexture(type: BlockTypeId) {
  const cached = pixelTextureCache.get(type);
  if (cached) return cached;
  if (typeof document === "undefined") return null;
  const pattern = getCatalogItem(type).texture;
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const context = canvas.getContext("2d");
  if (!context) return null;
  let seed = [...type].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  for (let y = 0; y < 16; y += 2) {
    for (let x = 0; x < 16; x += 2) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      let shade = ["#ffffff", "#d9d9d9", "#eeeeee", "#bcbcbc"][(seed >>> 28) % 4];
      if (pattern === "brick" && y % 6 === 0) shade = "#777777";
      else if (pattern === "wood" && x % 6 === 0) shade = "#999999";
      else if (pattern === "paper" && y % 6 === 0) shade = "#c8c8c8";
      else if (pattern === "water" && y % 6 === 0) shade = "#b0b0b0";
      else if (pattern === "glass" && (x + y) % 8 < 2) shade = "#ffffff";
      else if (pattern === "fabric" && (x + y) % 6 === 0) shade = "#a9a9a9";
      else if (pattern === "steel" && x % 8 === 0) shade = "#b3b3b3";
      else if (pattern === "gold" && (x + y) % 8 === 0) shade = "#bdbdbd";
      else if (pattern === "copper" && x % 8 < 2) shade = "#c2c2c2";
      else if (pattern === "nature" && seed % 5 === 0) shade = "#adadad";
      context.fillStyle = shade;
      context.fillRect(x, y, 2, 2);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  pixelTextureCache.set(type, texture);
  return texture;
}

function Block({ block, onClick }: { block: BlockData; onClick: (id: string, face: BlockFace) => void }) {
  const item = getCatalogItem(block.type);
  const texture = getPixelTexture(item.id);
  const handleClick = (event: THREE.Event & { stopPropagation: () => void; face?: THREE.Face }) => {
    event.stopPropagation();
    if (!event.face) return;
    const normal = event.face.normal;
    const components = [normal.x, normal.y, normal.z];
    const axis = components.reduce((best, value, index) => Math.abs(value) > Math.abs(components[best]) ? index : best, 0);
    const face: BlockFace = [0, 0, 0];
    face[axis] = Math.sign(components[axis]) || 1;
    onClick(block.id, face);
  };
  const parts = item.shape === "cube"
    ? [{ shape: "box" as const, position: [0, 0, 0] as ItemPart["position"], size: [1, 1, 1] as ItemPart["size"] }]
    : itemParts(item.id);

  return <group position={[block.x, block.y, block.z]}>
    {parts.map((part, index) => {
      const painted = block.color.toLowerCase() !== item.color.toLowerCase();
      const materialColor = painted ? block.color : part.color || block.color || item.color;
      const glass = item.texture === "glass" && !(item.id === "glassCup" && index > 0);
      const material = <meshStandardMaterial map={texture ?? undefined} color={materialColor}
        transparent={glass} opacity={glass ? 0.62 : part.opacity ?? 1}
        metalness={item.texture === "steel" || item.texture === "gold" || item.texture === "copper" ? 0.65 : 0}
        roughness={item.texture === "steel" || item.texture === "gold" || item.texture === "copper" ? 0.32 : 0.82} />;
      const shared = { position: part.position, castShadow: true, receiveShadow: true, onClick: handleClick };
      if (part.shape === "cylinder") return <mesh key={index} {...shared}><cylinderGeometry args={[part.size[0] / 2, part.size[2] / 2, part.size[1], 8]} />{material}</mesh>;
      if (part.shape === "sphere") return <mesh key={index} {...shared}><sphereGeometry args={[0.5, 8, 6]} />{material}</mesh>;
      if (part.shape === "rock") return <mesh key={index} {...shared} scale={part.size}><dodecahedronGeometry args={[0.5, 0]} />{material}</mesh>;
      return <mesh key={index} {...shared}><boxGeometry args={part.size} />{material}</mesh>;
    })}
  </group>;
}


export type RemotePlayer = { id: string; username: string; color: string; x: number; y: number; z: number; ry: number };

function Character({ shirt = "#e63946", legs }: { shirt?: string; legs?: React.RefObject<THREE.Group | null> }) {
  return <>
    <mesh raycast={() => null} position={[0, 0.95, 0]} castShadow><boxGeometry args={[0.5, 0.5, 0.5]} /><meshStandardMaterial color="#f2c9a0" /></mesh>
    <mesh raycast={() => null} position={[0, 0.5, 0]} castShadow><boxGeometry args={[0.55, 0.65, 0.3]} /><meshStandardMaterial color={shirt} /></mesh>
    <mesh raycast={() => null} position={[0, 1.12, 0.13]}><boxGeometry args={[0.53, 0.2, 0.26]} /><meshStandardMaterial color="#4a2c17" /></mesh>
    <mesh raycast={() => null} position={[-0.1, 0.97, 0.26]}><boxGeometry args={[0.07, 0.07, 0.02]} /><meshStandardMaterial color="#111" /></mesh>
    <mesh raycast={() => null} position={[0.1, 0.97, 0.26]}><boxGeometry args={[0.07, 0.07, 0.02]} /><meshStandardMaterial color="#111" /></mesh>
    <group ref={legs} position={[0, 0.2, 0]}>
      <mesh raycast={() => null} position={[-0.14, -0.02, 0]} castShadow><boxGeometry args={[0.2, 0.4, 0.22]} /><meshStandardMaterial color="#264a8c" /></mesh>
      <mesh raycast={() => null} position={[0.14, -0.02, 0]} castShadow><boxGeometry args={[0.2, 0.4, 0.22]} /><meshStandardMaterial color="#264a8c" /></mesh>
    </group>
  </>;
}

function Remote({ p }: { p: RemotePlayer }) {
  const group = useRef<THREE.Group>(null);
  const legs = useRef<THREE.Group>(null);
  const last = useRef(new THREE.Vector3(p.x, p.y, p.z));
  useFrame((state, delta) => {
    const g = group.current; if (!g) return;
    const target = new THREE.Vector3(p.x, p.y, p.z);
    const moving = g.position.distanceTo(target) > 0.05;
    g.position.lerp(target, Math.min(1, delta * 10));
    let d = p.ry - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    g.rotation.y += d * Math.min(1, delta * 10);
    if (legs.current) legs.current.rotation.x = moving ? Math.sin(state.clock.elapsedTime * 10) * 0.6 : 0;
    last.current.copy(g.position);
  });
  return <group ref={group} position={[p.x, p.y, p.z]}>
    <Character shirt={p.color} legs={legs} />
    <Html position={[0, 1.55, 0]} center distanceFactor={9} style={{ pointerEvents: "none" }}>
      <span style={{ fontFamily: "var(--font-pixel), monospace", fontSize: 11, color: "#fff", background: "#1b1230cc", border: "3px solid #0d0820", padding: "3px 6px", whiteSpace: "nowrap" }}>{p.username}</span>
    </Html>
  </group>;
}

function Player({ blocks, shirt, onMove }: { blocks: BlockData[]; shirt?: string; onMove?: (x: number, y: number, z: number, ry: number) => void }) {
  const lastSend = useRef(0);
  const group = useRef<THREE.Group>(null);
  const legs = useRef<THREE.Group>(null);
  const keys = useRef(new Set<string>());
  const { camera, controls } = useThree();
  const vel = useRef(0);
  const dir = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();

  useEffect(() => {
    const typing = (e: KeyboardEvent) => ["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName);
    const down = (e: KeyboardEvent) => { if (!typing(e)) keys.current.add(e.key.toLowerCase()); };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  useFrame((state, delta) => {
    const g = group.current; if (!g) return;
    const k = keys.current;
    const f = (k.has("w") || k.has("arrowup") ? 1 : 0) - (k.has("s") || k.has("arrowdown") ? 1 : 0);
    const r = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0);
    camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    right.crossVectors(fwd, new THREE.Vector3(0, 1, 0));
    dir.set(0, 0, 0).addScaledVector(fwd, f).addScaledVector(right, r);
    const moving = dir.lengthSq() > 0;
    const before = g.position.clone();
    if (moving) {
      dir.normalize();
      g.position.addScaledVector(dir, 4 * delta);
      g.rotation.y = Math.atan2(dir.x, dir.z);
    }
    // Stand on top of the highest block under the player; walls stop movement.
    const cx = Math.round(g.position.x), cz = Math.round(g.position.z);
    const col = blocks.filter(b => b.x === cx && b.z === cz).map(b => b.y);
    const top = col.length ? Math.max(...col) + 0.5 : -0.5;
    if (top - before.y > 0.6) { g.position.x = before.x; g.position.z = before.z; }
    const floor = (() => {
      const bx = Math.round(g.position.x), bz = Math.round(g.position.z);
      const ys = blocks.filter(b => b.x === bx && b.z === bz).map(b => b.y);
      return ys.length ? Math.max(...ys) + 0.5 : -0.5;
    })();
    vel.current -= 20 * delta;
    g.position.y += vel.current * delta;
    if (g.position.y <= floor) { g.position.y = floor; vel.current = 0; if (k.has(" ")) vel.current = 7; }
    if (legs.current) legs.current.rotation.x = moving ? Math.sin(state.clock.elapsedTime * 10) * 0.6 : 0;
    if (onMove && state.clock.elapsedTime - lastSend.current > 0.1) { lastSend.current = state.clock.elapsedTime; onMove(g.position.x, g.position.y, g.position.z, g.rotation.y); }
    const c = controls as unknown as { target: THREE.Vector3; update: () => void } | null;
    if (c?.target) {
      const delta3 = g.position.clone().add(new THREE.Vector3(0, 0.8, 0)).sub(c.target).multiplyScalar(Math.min(1, delta * 6));
      c.target.add(delta3); camera.position.add(delta3); c.update();
    }
  });

  return <group ref={group} position={[2, 2, 3]}><Character shirt={shirt} legs={legs} /></group>;
}

// Ground and grid follow the camera so the world never ends.
function Ground({ onGroundClick }: { onGroundClick: (point: [number, number, number]) => void }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.position.set(Math.round(camera.position.x), 0, Math.round(camera.position.z));
  });
  return <group ref={ref}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.51, 0]} receiveShadow
      onClick={e => { e.stopPropagation(); onGroundClick([Math.round(e.point.x), 0, Math.round(e.point.z)]); }}>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial color="#83b96d" />
    </mesh>
  </group>;
}

export default function GameCanvas({ blocks, onBlockClick, onGroundClick, fov = 55, shirt, remotePlayers = [], onPlayerMove }: {
  blocks: BlockData[];
  onBlockClick: (id: string, face: BlockFace) => void;
  onGroundClick: (point: [number, number, number]) => void;
  fov?: number;
  shirt?: string;
  remotePlayers?: RemotePlayer[];
  onPlayerMove?: (x: number, y: number, z: number, ry: number) => void;
}) {
  return <Canvas shadows camera={{ position: [9, 8, 11], fov }}>
    <color attach="background" args={["#9ad9f8"]} />
    <fog attach="fog" args={["#9ad9f8", 60, 160]} />
    <ambientLight intensity={0.75} />
    <directionalLight position={[8, 12, 5]} intensity={1.4} castShadow />
    <Player blocks={blocks} shirt={shirt} onMove={onPlayerMove} />
    {remotePlayers.map(p => <Remote key={p.id} p={p} />)}
    {blocks.map(block => <Block key={block.id} block={block} onClick={onBlockClick} />)}
    <Ground onGroundClick={onGroundClick} />
    <Grid position={[0, -0.5, 0]} cellSize={1} cellThickness={0.5} sectionSize={5} sectionThickness={1} fadeDistance={60} infiniteGrid />
    <OrbitControls makeDefault minDistance={3} maxDistance={35} maxPolarAngle={Math.PI / 2.05} />
  </Canvas>;
}
