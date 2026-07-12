"use client";

import { useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, RoundedBox, Float } from "@react-three/drei";
import { useRef } from "react";
import type { Group } from "three";
import { supportsWebGL } from "@/components/webgl";

// Rotatable "market crate" viewer on the product detail page. Drag to spin.
// Uses primitive geometry (no network-loaded models) and renders on demand.

const palette: Record<string, string> = {
  "Fruits & Vegetables": "#2E6B41",
  Fruits: "#E8720C",
  Vegetables: "#2E6B41",
  "Dairy & Eggs": "#D9CBA0",
  Bakery: "#C89B6A",
  Beverages: "#3A6EA5",
  Household: "#8C8F86",
};

function Crate({ color }: { color: string }): JSX.Element {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.25;
  });
  return (
    <group ref={group}>
      <Float speed={1.2} rotationIntensity={0.2} floatIntensity={0.6}>
        <RoundedBox args={[1.9, 1.1, 1.3]} radius={0.08} position={[0, -0.35, 0]}>
          <meshStandardMaterial color="#B98A5E" roughness={0.7} />
        </RoundedBox>
        <mesh position={[-0.45, 0.45, 0]}>
          <sphereGeometry args={[0.42, 40, 40]} />
          <meshStandardMaterial color={color} roughness={0.45} />
        </mesh>
        <mesh position={[0.35, 0.5, 0.2]} scale={[0.85, 1, 0.85]}>
          <sphereGeometry args={[0.36, 40, 40]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
        <mesh position={[0.75, 0.35, -0.3]}>
          <icosahedronGeometry args={[0.3, 0]} />
          <meshStandardMaterial color="#5FA97A" flatShading roughness={0.5} />
        </mesh>
      </Float>
    </group>
  );
}

export default function ProductViewer3D({ categoryName }: { categoryName: string }): JSX.Element {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  useEffect(() => setWebgl(supportsWebGL()), []);

  if (!webgl) return <div aria-hidden className="h-full w-full rounded-2xl bg-mist/60" />;

  return (
    <Canvas aria-label="Interactive 3D product crate — drag to rotate" dpr={[1, 1.5]} camera={{ position: [0, 0.6, 4], fov: 40 }} gl={{ alpha: true }}>
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 5, 4]} intensity={1.3} />
      <Crate color={palette[categoryName] ?? "#2E6B41"} />
      <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={0.9} maxPolarAngle={1.7} />
    </Canvas>
  );
}
