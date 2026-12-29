"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Grid, Html, OrbitControls } from "@react-three/drei";
import type { BlockData } from "./types";

export type BlockFace = [number, number, number];

function Block({ block, onClick }: { block: BlockData; onClick: (id: string, face: BlockFace) => void }) {
  return <mesh position={[block.x, block.y, block.z]} castShadow receiveShadow
    onClick={e => {
      e.stopPropagation();
      if (!e.face) return;
      const normal = e.face.normal;
      onClick(block.id, [Math.round(normal.x), Math.round(normal.y), Math.round(normal.z)]);
    }}>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial color={block.color} />
  </mesh>;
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
