"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { useReducedMotion } from "framer-motion";
import type { Group } from "three";
import { supportsWebGL } from "@/components/webgl";

// Interactive hero: stylised produce forms drifting over the fold, easing
// toward the pointer. Lazy-mounted (see page.tsx), capped DPR, primitive
// geometry only — no downloaded models — so it stays smooth on mid-range phones.

function Produce({ paused }: { paused: boolean }): JSX.Element {
  const group = useRef<Group>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: PointerEvent): void => {
      pointer.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((state) => {
    if (!group.current || paused) return;
    const t = state.clock.elapsedTime;
    group.current.rotation.y = t * 0.08 + pointer.current.x * 0.25;
    group.current.rotation.x = pointer.current.y * 0.12;
  });

  return (
    <group ref={group}>
      <Float speed={1.4} rotationIntensity={0.6} floatIntensity={1.2}>
        <mesh position={[-1.7, 0.4, 0]}>
          <sphereGeometry args={[0.62, 48, 48]} />
          <meshStandardMaterial color="#E8720C" roughness={0.45} />
        </mesh>
      </Float>
      <Float speed={1.1} rotationIntensity={0.8} floatIntensity={1}>
        <mesh position={[0.2, -0.5, 0.4]} scale={[0.8, 1.05, 0.8]}>
          <sphereGeometry args={[0.55, 48, 48]} />
          <meshStandardMaterial color="#2E6B41" roughness={0.5} />
        </mesh>
      </Float>
      <Float speed={1.7} rotationIntensity={1} floatIntensity={1.4}>
        <mesh position={[1.8, 0.6, -0.3]} rotation={[0.8, 0.2, 0]}>
          <torusGeometry args={[0.42, 0.2, 24, 64]} />
          <meshStandardMaterial color="#C89B6A" roughness={0.6} />
        </mesh>
      </Float>
      <Float speed={1.2} rotationIntensity={0.7} floatIntensity={1.1}>
        <mesh position={[0.9, -0.9, 0.2]} rotation={[0, 0, 1.1]}>
          <capsuleGeometry args={[0.16, 0.8, 8, 24]} />
          <meshStandardMaterial color="#8C2F39" roughness={0.5} />
        </mesh>
      </Float>
      <Float speed={0.9} rotationIntensity={0.5} floatIntensity={0.8}>
        <mesh position={[-0.6, 1.1, -0.4]} rotation={[0.4, 0.6, 0.2]}>
          <icosahedronGeometry args={[0.4, 0]} />
          <meshStandardMaterial color="#5FA97A" flatShading roughness={0.4} />
        </mesh>
      </Float>
    </group>
  );
}

export default function Hero3D(): JSX.Element {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => setWebgl(supportsWebGL()), []);

  if (webgl === false) {
    // Graceful static fallback for devices without WebGL.
    return (
      <div aria-hidden className="h-full w-full bg-[radial-gradient(circle_at_30%_30%,#5FA97A33,transparent_60%),radial-gradient(circle_at_70%_60%,#E8720C2e,transparent_55%)]" />
    );
  }
  if (webgl === null) return <div aria-hidden className="h-full w-full" />;

  return (
    <Canvas aria-hidden dpr={[1, 1.5]} camera={{ position: [0, 0, 5.2], fov: 42 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 6, 5]} intensity={1.4} />
      <directionalLight position={[-5, -2, 2]} intensity={0.4} color="#F7F8F3" />
      <Produce paused={reduced ?? false} />
    </Canvas>
  );
}
