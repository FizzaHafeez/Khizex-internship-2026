"use client";

import { useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { supportsWebGL } from "@/components/webgl";

// The empty-cart state gets a gently bobbing wireframe basket instead of a
// static icon — small scene, primitives only.
function Basket(): JSX.Element {
  const group = useRef<Group>(null);
  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.rotation.y = t * 0.4;
    group.current.position.y = Math.sin(t * 1.2) * 0.12;
  });
  return (
    <group ref={group} rotation={[0.35, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.9, 0.65, 0.8, 24, 1, true]} />
        <meshStandardMaterial color="#2E6B41" wireframe />
      </mesh>
      <mesh position={[0, 0.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.55, 0.045, 12, 40, Math.PI]} />
        <meshStandardMaterial color="#E8720C" />
      </mesh>
    </group>
  );
}

export default function EmptyCart3D(): JSX.Element {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  useEffect(() => setWebgl(supportsWebGL()), []);
  if (!webgl) return <div aria-hidden className="mx-auto h-40 w-40 rounded-full bg-mist/60" />;
  return (
    <div className="mx-auto h-48 w-48">
      <Canvas aria-hidden dpr={[1, 1.5]} camera={{ position: [0, 0.4, 3.2], fov: 40 }} gl={{ alpha: true }}>
        <ambientLight intensity={1} />
        <directionalLight position={[2, 4, 3]} intensity={1.2} />
        <Basket />
      </Canvas>
    </div>
  );
}
