"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";

/* ---------- story layout: one station per chapter, all on one fiber line ---------- */
export const STATIONS = [0, 14, 28, 42, 56];
const INK = "#1c1c1a";
const YELLOW = "#f2b632";

// sky per chapter: intro, 2020, 2022, 2023, 2026 (night cutover), now (dawn)
const SKY = ["#dce4e9", "#dbe4ea", "#d5dfe6", "#c4d0da", "#0f1828", "#f1c48c"].map((c) => new THREE.Color(c));
const NIGHT = [0, 0, 0, 0.15, 1, 0.25];

const progress = { step: 0 };

function readProgress() {
  const el = document.getElementById("story");
  if (!el) return 0;
  const r = el.getBoundingClientRect();
  const span = r.height - window.innerHeight;
  const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  return p * STATIONS.length; // 0 = intro, 1..5 = chapters
}

/* ---------- a box with an ink outline: the brutal building block ---------- */
function Block({ size, position, color, rotation, emissive, emissiveIntensity = 0 }: {
  size: [number, number, number]; position: [number, number, number]; color: string;
  rotation?: [number, number, number]; emissive?: string; emissiveIntensity?: number;
}) {
  const [w, h, d] = size;
  const geo = useMemo(() => new THREE.BoxGeometry(w, h, d), [w, h, d]);
  const edges = useMemo(() => new THREE.EdgesGeometry(geo), [geo]);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo}>
        <meshStandardMaterial color={color} flatShading emissive={emissive ?? "#000000"} emissiveIntensity={emissiveIntensity} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={INK} />
      </lineSegments>
    </group>
  );
}

function Pole({ position, height, radius = 0.08, color = "#8a8a84" }: { position: [number, number, number]; height: number; radius?: number; color?: string }) {
  return (
    <mesh position={[position[0], position[1] + height / 2, position[2]]}>
      <cylinderGeometry args={[radius, radius, height, 6]} />
      <meshStandardMaterial color={color} flatShading />
    </mesh>
  );
}

/* ---------- 2020: SMK Negeri 1 Bukateja ---------- */
function School({ x }: { x: number }) {
  return (
    <group position={[x, 0, 0]}>
      <Block size={[6.5, 2.8, 3]} position={[0, 1.4, -3.5]} color="#efece4" />
      <Block size={[7, 0.5, 3.6]} position={[0, 3.05, -3.5]} color="#c8442f" />
      {[-2.4, -0.8, 0.8, 2.4].map((wx) => <Block key={wx} size={[0.9, 0.9, 0.06]} position={[wx, 1.6, -1.98]} color="#9fc3d6" />)}
      <Pole position={[4.6, 0, -1.2]} height={4.4} />
      <Block size={[1.3, 0.38, 0.05]} position={[5.27, 4.1, -1.2]} color="#d6312b" />
      <Block size={[1.3, 0.38, 0.05]} position={[5.27, 3.72, -1.2]} color="#ffffff" />
      <Block size={[2.2, 0.12, 1.1]} position={[-1.6, 0.9, 0.6]} color="#b98a5e" />
      <Block size={[1.1, 0.75, 0.1]} position={[-1.6, 1.4, 0.35]} color="#2b2d31" />
      <Block size={[0.95, 0.6, 0.02]} position={[-1.6, 1.42, 0.41]} color="#2f6fd6" emissive="#2f6fd6" emissiveIntensity={0.6} />
      {[-2.5, -0.7].map((lx) => <Block key={lx} size={[0.1, 0.85, 0.1]} position={[lx, 0.42, 0.6]} color="#7a5a3c" />)}
    </group>
  );
}

/* ---------- 2022: Telkom Indonesia, work orders ---------- */
function Office({ x }: { x: number }) {
  const papers = useMemo(() => Array.from({ length: 7 }, (_, i) => ({ y: 0.95 + i * 0.06, r: (i % 3 - 1) * 0.12 })), []);
  return (
    <group position={[x, 0, 0]}>
      <Block size={[3.2, 7, 3.2]} position={[-1, 3.5, -4]} color="#f1f1ed" />
      <Block size={[3.26, 0.55, 3.26]} position={[-1, 6.2, -4]} color="#e42313" />
      {[1, 2.6, 4.2].map((wy) => <Block key={wy} size={[2.6, 0.5, 0.06]} position={[-1, wy, -2.38]} color="#9fc3d6" />)}
      <Pole position={[3.2, 0, -3]} height={9} radius={0.12} />
      {[5.5, 7, 8.3].map((dy, i) => (
        <mesh key={dy} position={[3.2 + (i % 2 ? -0.35 : 0.35), dy, -3]} rotation={[0, 0, Math.PI / 2 * (i % 2 ? -1 : 1)]}>
          <cylinderGeometry args={[0.35, 0.35, 0.12, 8]} />
          <meshStandardMaterial color="#d9d9d3" flatShading />
        </mesh>
      ))}
      <Block size={[2.4, 0.12, 1.4]} position={[1.4, 0.85, 0.6]} color="#b98a5e" />
      {papers.map((p, i) => <Block key={i} size={[0.8, 0.04, 1.05]} position={[1.4, p.y, 0.6]} rotation={[0, p.r, 0]} color="#fbfbf7" />)}
    </group>
  );
}

/* ---------- 2023: Politeknik Negeri Semarang ---------- */
function Campus({ x, still }: { x: number; still: boolean }) {
  const badge = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (badge.current && !still) badge.current.rotation.y += dt * 0.8; });
  return (
    <group position={[x, 0, 0]}>
      <Block size={[8.5, 3.2, 3]} position={[0, 1.6, -4]} color="#e3e6e8" />
      <Block size={[9, 0.5, 3.6]} position={[0, 3.45, -4]} color="#3a5a8c" />
      {[-3.4, -1.7, 0, 1.7, 3.4].map((cx) => <Pole key={cx} position={[cx, 0, -2.2]} height={3.2} radius={0.22} color="#f4f4f0" />)}
      {["#2f6fd6", YELLOW, "#23824a"].map((c, i) => <Block key={c} size={[1.3, 0.28, 0.95]} position={[-2.6, 0.14 + i * 0.28, 0.7]} rotation={[0, i * 0.15, 0]} color={c} />)}
      <group ref={badge} position={[2.6, 1.4, 0.8]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.7, 0.7, 0.12, 20]} />
          <meshStandardMaterial color={YELLOW} flatShading metalness={0.2} roughness={0.5} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.07]}>
          <cylinderGeometry args={[0.45, 0.45, 0.02, 20]} />
          <meshStandardMaterial color="#ffffff" flatShading />
        </mesh>
      </group>
      <Pole position={[2.6, 0, 0.8]} height={0.75} radius={0.06} />
    </group>
  );
}

/* ---------- 2026: Weave, the night cutover ---------- */
function NightShift({ x, still }: { x: number; still: boolean }) {
  const leds = useRef<THREE.MeshStandardMaterial[]>([]);
  const ledList = useMemo(() => Array.from({ length: 12 }, (_, i) => ({ y: 0.6 + Math.floor(i / 2) * 0.55, x: i % 2 ? 0.35 : -0.35, c: i % 3 ? "#3ccf7d" : YELLOW, phase: i * 0.7 })), []);
  const towers = useMemo(() => [-7, -4, -1, 2.5, 6, 9].map((tx, i) => ({ x: tx, z: -7 - (i % 2) * 2.2, h: 3 + (i % 3) * 1.2 })), []);
  useFrame(({ clock }) => {
    if (still) return;
    leds.current.forEach((m, i) => { if (m) m.emissiveIntensity = 0.6 + 1.4 * (Math.sin(clock.elapsedTime * 3 + ledList[i].phase) > 0.2 ? 1 : 0); });
  });
  return (
    <group position={[x, 0, 0]}>
      <Block size={[1.8, 4.2, 1.5]} position={[0, 2.1, -1.2]} color="#26282b" />
      {ledList.map((l, i) => (
        <mesh key={i} position={[l.x, l.y, -0.43]}>
          <boxGeometry args={[0.22, 0.08, 0.04]} />
          <meshStandardMaterial ref={(m) => { if (m) leds.current[i] = m; }} color={l.c} emissive={l.c} emissiveIntensity={1.4} />
        </mesh>
      ))}
      {towers.map((t, i) => (
        <group key={i}>
          <Pole position={[t.x, 0, t.z]} height={t.h} radius={0.1} color="#5a5a55" />
          <mesh position={[t.x, t.h + 0.12, t.z]}>
            <sphereGeometry args={[0.16, 8, 8]} />
            <meshStandardMaterial color="#ff4d3d" emissive="#ff4d3d" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}
      <mesh position={[8, 13, -24]}>
        <sphereGeometry args={[1.4, 16, 16]} />
        <meshStandardMaterial color="#f4f1e6" emissive="#f4f1e6" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

/* ---------- now: Jakarta at dawn, Monas and the Louvre pyramid ---------- */
function Jakarta({ x }: { x: number }) {
  const towers = useMemo(() => [
    [-7, 5, "#b9c0c7"], [-5, 8, "#9aa4ae"], [-3.2, 6, "#c9ced3"], [3.4, 7, "#aab3bb"], [5.4, 10, "#8d98a3"], [7.6, 6.5, "#c2c8cd"], [9.4, 4.5, "#b0b8bf"],
  ] as const, []);
  return (
    <group position={[x, 0, 0]}>
      {towers.map(([tx, h, c]) => <Block key={tx} size={[1.7, h, 1.7]} position={[tx, h / 2, -7.5]} color={c} />)}
      <Block size={[2.6, 0.7, 2.6]} position={[0, 0.35, -2.5]} color="#efece4" />
      <mesh position={[0, 0.7 + 3.4, -2.5]} rotation={[0, Math.PI / 4, 0]}>
        <cylinderGeometry args={[0.28, 0.5, 6.8, 4]} />
        <meshStandardMaterial color="#f4f2ec" flatShading />
      </mesh>
      <mesh position={[0, 7.85, -2.5]}>
        <coneGeometry args={[0.4, 0.9, 6]} />
        <meshStandardMaterial color={YELLOW} emissive={YELLOW} emissiveIntensity={0.8} flatShading />
      </mesh>
      <mesh position={[-3.6, 0.85, 0.6]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.4, 1.7, 4]} />
        <meshStandardMaterial color="#7fb2e0" flatShading transparent opacity={0.85} />
      </mesh>
      <mesh position={[12, 4, -30]}>
        <sphereGeometry args={[2.6, 20, 20]} />
        <meshStandardMaterial color="#ffb05a" emissive="#ff9a3c" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

/* ---------- the fiber that ties every chapter together ---------- */
const FIBER = new THREE.CatmullRomCurve3(
  [[-10, 2], [0, 2.4], [7, 1.2], [14, 2.6], [21, 3.2], [28, 2.4], [35, 1.4], [42, 2.4], [49, 3], [56, 2.4], [66, 2]].map(([x, z]) => new THREE.Vector3(x, 0.14, z)),
);
const uAt = (x: number) => (x + 10) / 76;

function Fiber({ still }: { still: boolean }) {
  const tube = useMemo(() => new THREE.TubeGeometry(FIBER, 300, 0.08, 6, false), []);
  const head = useRef<THREE.Mesh>(null);
  const runners = useRef<THREE.Mesh[]>([]);
  const u = useRef(0);
  useFrame(({ clock }, dt) => {
    const s = progress.step;
    const i = Math.min(STATIONS.length - 1, Math.max(0, Math.round(s) - 1));
    const target = s < 0.5 ? uAt(-10) : uAt(STATIONS[i]);
    u.current += (target - u.current) * (1 - Math.exp(-dt * 4));
    head.current?.position.copy(FIBER.getPointAt(Math.min(1, Math.max(0, u.current))));
    runners.current.forEach((m, k) => {
      if (!m) return;
      m.visible = !still;
      if (!still) m.position.copy(FIBER.getPointAt((clock.elapsedTime * 0.04 + k / 3) % 1));
    });
  });
  return (
    <group>
      <mesh geometry={tube}>
        <meshStandardMaterial color={YELLOW} emissive={YELLOW} emissiveIntensity={0.25} flatShading />
      </mesh>
      <mesh ref={head}>
        <sphereGeometry args={[0.32, 16, 16]} />
        <meshStandardMaterial color="#fff6d8" emissive="#ffd25a" emissiveIntensity={2} />
      </mesh>
      {[0, 1, 2].map((k) => (
        <mesh key={k} ref={(m) => { if (m) runners.current[k] = m; }}>
          <sphereGeometry args={[0.14, 8, 8]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffe08a" emissiveIntensity={1.6} />
        </mesh>
      ))}
    </group>
  );
}

function Stars() {
  const ref = useRef<THREE.PointsMaterial>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pts = new Float32Array(240 * 3);
    for (let i = 0; i < 240; i++) { pts[i * 3] = 10 + Math.random() * 70; pts[i * 3 + 1] = 8 + Math.random() * 20; pts[i * 3 + 2] = -18 - Math.random() * 20; }
    g.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    return g;
  }, []);
  useFrame(() => { if (ref.current) ref.current.opacity = nightAt(progress.step); });
  return <points geometry={geo}><pointsMaterial ref={ref} color="#ffffff" size={0.18} transparent opacity={0} /></points>;
}

/* ---------- camera and sky follow the scroll ---------- */
function mix(a: number, b: number, t: number) { return a + (b - a) * t; }
function ease(t: number) { const k = Math.min(1, Math.max(0, (t - 0.25) / 0.5)); return k * k * (3 - 2 * k); }
function nightAt(s: number) { const i = Math.floor(s), f = ease(s - i); return mix(NIGHT[Math.min(i, 5)], NIGHT[Math.min(i + 1, 5)], f); }

function Director() {
  const { camera, scene, size } = useThree();
  const amb = useRef<THREE.AmbientLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const curLook = useRef(new THREE.Vector3(28, 0, 0));
  const sky = useMemo(() => new THREE.Color(), []);
  const first = useRef(true);

  useEffect(() => {
    scene.fog = new THREE.Fog(SKY[0], 40, 110);
    const onScroll = () => { progress.step = readProgress(); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [scene]);

  function shot(i: number, out: THREE.Vector3, lookOut: THREE.Vector3) {
    const narrow = size.width < size.height;
    if (i <= 0) {
      out.set(narrow ? 30 : 26, narrow ? 20 : 20, narrow ? 40 : 38);
      lookOut.set(narrow ? 30 : 28, narrow ? -2 : 0, 0);
      return;
    }
    const x = STATIONS[i - 1];
    const cardLeft = i % 2 === 1; // chapters 1, 3, 5 put the card on the left, so the diorama sits right
    const shift = narrow ? 0 : cardLeft ? -3.6 : 3.6;
    out.set(x + shift - 3, narrow ? 8.5 : 5.5, narrow ? 17 : 11.5);
    lookOut.set(x + shift, narrow ? -0.6 : 1.4, -1.5);
  }

  const a = useMemo(() => new THREE.Vector3(), []), b = useMemo(() => new THREE.Vector3(), []);
  const la = useMemo(() => new THREE.Vector3(), []), lb = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const s = progress.step;
    const i = Math.floor(s), f = ease(s - i);
    shot(i, a, la); shot(Math.min(i + 1, STATIONS.length), b, lb);
    pos.lerpVectors(a, b, f); look.lerpVectors(la, lb, f);
    const k = first.current ? 1 : 1 - Math.exp(-dt * 5);
    first.current = false;
    camera.position.lerp(pos, k);
    curLook.current.lerp(look, k);
    camera.lookAt(curLook.current);

    sky.copy(SKY[Math.min(i, 5)]).lerp(SKY[Math.min(i + 1, 5)], f);
    scene.background = sky;
    if (scene.fog) (scene.fog as THREE.Fog).color.copy(sky);
    const n = nightAt(s);
    if (amb.current) amb.current.intensity = mix(0.75, 0.22, n);
    if (sun.current) { sun.current.intensity = mix(1.6, 0.35, n); sun.current.color.setHSL(mix(0.11, 0.62, n), mix(0.25, 0.4, n), mix(0.95, 0.75, n)); }
  });

  return (
    <>
      <ambientLight ref={amb} intensity={0.75} />
      <directionalLight ref={sun} position={[20, 30, 18]} intensity={1.6} />
      <hemisphereLight args={["#ffffff", "#8c8c84", 0.35]} />
    </>
  );
}

function World({ still }: { still: boolean }) {
  return (
    <>
      <Director />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[28, 0, 0]}>
        <planeGeometry args={[160, 140]} />
        <meshStandardMaterial color="#cfcfc7" flatShading />
      </mesh>
      <Fiber still={still} />
      <Stars />
      <School x={STATIONS[0]} />
      <Office x={STATIONS[1]} />
      <Campus x={STATIONS[2]} still={still} />
      <NightShift x={STATIONS[3]} still={still} />
      <Jakarta x={STATIONS[4]} />
    </>
  );
}

/* ---------- if WebGL is missing, the gradient behind stays and the text still reads ---------- */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function StoryCanvas({ onReady }: { onReady?: () => void }) {
  const [active, setActive] = useState(true);
  const [still, setStill] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setStill(mq.matches);
    const onMq = () => setStill(mq.matches);
    mq.addEventListener("change", onMq);
    const el = document.getElementById("story");
    const io = el ? new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "100px" }) : null;
    if (el && io) io.observe(el);
    return () => { mq.removeEventListener("change", onMq); io?.disconnect(); };
  }, []);
  return (
    <Guard>
      <Canvas
        frameloop={active ? "always" : "never"}
        dpr={[1, 1.5]}
        camera={{ fov: 42, near: 0.5, far: 160, position: [26, 20, 38] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        aria-hidden="true"
        onCreated={() => requestAnimationFrame(() => onReady?.())}
      >
        <World still={still} />
      </Canvas>
    </Guard>
  );
}
