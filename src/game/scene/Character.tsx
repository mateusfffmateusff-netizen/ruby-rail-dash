import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { getSkin } from "../skins";

export interface Motion {
  mode: "idle" | "run" | "air" | "slide" | "dead";
  speed: number;
}

// Light procedural character: every skin has its own silhouette (cap, antenna, katana, helmet, crown).
export function Character({ skinId, motion }: { skinId: string; motion: { current: Motion } }) {
  const skin = getSkin(skinId);
  const root = useRef<Group>(null);
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const legL = useRef<Group>(null);
  const legR = useRef<Group>(null);
  const cape = useRef<Group>(null);
  const t = useRef(0);

  useFrame((_, deltaRaw) => {
    const dt = Math.min(deltaRaw, 0.05);
    const m = motion.current;
    const k = 1 - Math.exp(-14 * dt);
    let la = 0;
    let ra = 0;
    let ll = 0;
    let rl = 0;
    let lean = 0;
    let lift = 0;
    if (m.mode === "run") {
      t.current += dt * (7 + m.speed * 0.35);
      const s = Math.sin(t.current);
      ll = s * 0.95;
      rl = -s * 0.95;
      la = -s * 0.8;
      ra = s * 0.8;
      lean = -0.12;
      lift = Math.abs(Math.cos(t.current)) * 0.06;
    } else if (m.mode === "air") {
      ll = 0.9;
      rl = -0.5;
      la = -2.4;
      ra = -2.4;
      lean = -0.05;
    } else if (m.mode === "slide") {
      ll = -1.35;
      rl = -1.2;
      la = 0.5;
      ra = 0.5;
      lean = 1.25;
      lift = -0.55;
    } else if (m.mode === "dead") {
      lean = 1.5;
      lift = -0.6;
      la = -1.5;
      ra = -1.5;
    } else {
      t.current += dt * 2;
      la = Math.sin(t.current) * 0.08;
      ra = -la;
      lift = Math.sin(t.current) * 0.015;
    }
    const lerp = (g: Group | null, target: number) => {
      if (g) g.rotation.x += (target - g.rotation.x) * k;
    };
    lerp(armL.current, la);
    lerp(armR.current, ra);
    lerp(legL.current, ll);
    lerp(legR.current, rl);
    if (root.current) {
      root.current.rotation.x += (lean - root.current.rotation.x) * k;
      root.current.position.y += (lift - root.current.position.y) * k;
    }
    if (cape.current) {
      const target =
        m.mode === "run" || m.mode === "air" ? 0.7 + Math.sin(t.current * 2) * 0.12 : 0.12;
      cape.current.rotation.x += (target - cape.current.rotation.x) * k;
    }
  });

  const body = (
    <meshStandardMaterial
      color={skin.body}
      roughness={0.55}
      metalness={skin.style === "robot" || skin.style === "king" ? 0.6 : 0.1}
    />
  );
  const limbs = (
    <meshStandardMaterial
      color={skin.limbs}
      roughness={0.6}
      metalness={skin.style === "robot" ? 0.6 : 0.05}
    />
  );
  const glow = (
    <meshStandardMaterial color={skin.accent} emissive={skin.accent} emissiveIntensity={1.6} />
  );

  // The character faces -z (running away from the camera); the back is at +z.
  return (
    <group ref={root}>
      {/* torso */}
      <mesh position={[0, 1.15, 0]} castShadow>
        {skin.style === "robot" ? (
          <boxGeometry args={[0.6, 0.62, 0.36]} />
        ) : (
          <capsuleGeometry args={[0.25, 0.3, 6, 14]} />
        )}
        {body}
      </mesh>
      {/* head */}
      <mesh position={[0, 1.7, 0]} castShadow>
        {skin.style === "robot" ? (
          <boxGeometry args={[0.44, 0.38, 0.4]} />
        ) : (
          <sphereGeometry args={[0.23, 18, 14]} />
        )}
        <meshStandardMaterial
          color={skin.head}
          roughness={0.6}
          metalness={skin.style === "robot" ? 0.7 : 0}
        />
      </mesh>
      {/* arms */}
      {([-1, 1] as const).map((side) => (
        <group key={side} ref={side === -1 ? armL : armR} position={[side * 0.36, 1.38, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <capsuleGeometry args={[0.085, 0.36, 4, 10]} />
            {skin.style === "king" || skin.style === "runner" ? body : limbs}
          </mesh>
          <mesh position={[0, -0.5, 0]}>
            <sphereGeometry args={[0.095, 10, 8]} />
            <meshStandardMaterial
              color={skin.style === "runner" || skin.style === "king" ? skin.head : skin.limbs}
            />
          </mesh>
        </group>
      ))}
      {/* legs */}
      {([-1, 1] as const).map((side) => (
        <group key={side} ref={side === -1 ? legL : legR} position={[side * 0.15, 0.86, 0]}>
          <mesh position={[0, -0.36, 0]} castShadow>
            <capsuleGeometry args={[0.105, 0.46, 4, 10]} />
            {limbs}
          </mesh>
          <mesh position={[0, -0.76, -0.06]} castShadow>
            <boxGeometry args={[0.2, 0.16, 0.36]} />
            <meshStandardMaterial
              color={skin.shoes}
              roughness={0.4}
              emissive={skin.shoes}
              emissiveIntensity={0.12}
            />
          </mesh>
        </group>
      ))}

      {skin.style === "runner" && (
        <>
          <mesh position={[0, 1.8, 0]}>
            <sphereGeometry args={[0.245, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {glow}
          </mesh>
          <mesh position={[0, 1.8, -0.27]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.3, 0.03, 0.22]} />
            {glow}
          </mesh>
          <mesh position={[0, 1.2, 0.3]} castShadow>
            <boxGeometry args={[0.4, 0.46, 0.2]} />
            <meshStandardMaterial color="#1e1b4b" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.2, 0.405]}>
            <boxGeometry args={[0.28, 0.06, 0.02]} />
            {glow}
          </mesh>
        </>
      )}
      {skin.style === "robot" && (
        <>
          <mesh position={[0, 1.72, -0.205]}>
            <boxGeometry args={[0.34, 0.1, 0.02]} />
            {glow}
          </mesh>
          <mesh position={[0, 1.72, 0.205]}>
            <boxGeometry args={[0.2, 0.06, 0.02]} />
            {glow}
          </mesh>
          <mesh position={[0, 2.02, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.28, 6]} />
            {limbs}
          </mesh>
          <mesh position={[0, 2.18, 0]}>
            <sphereGeometry args={[0.06, 10, 8]} />
            {glow}
          </mesh>
          <mesh position={[0, 1.18, 0.185]}>
            <boxGeometry args={[0.36, 0.3, 0.02]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 1.18, 0.2]}>
            <circleGeometry args={[0.08, 16]} />
            {glow}
          </mesh>
        </>
      )}
      {skin.style === "ninja" && (
        <>
          <mesh position={[0, 1.76, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.232, 0.035, 8, 20]} />
            {glow}
          </mesh>
          {([-1, 1] as const).map((side) => (
            <mesh key={side} position={[side * 0.07, 1.68, 0.36]} rotation={[0.5, side * 0.3, 0]}>
              <boxGeometry args={[0.07, 0.02, 0.32]} />
              {glow}
            </mesh>
          ))}
          <mesh position={[0, 1.7, -0.215]}>
            <boxGeometry args={[0.26, 0.05, 0.02]} />
            <meshStandardMaterial color="#f2c9a0" />
          </mesh>
          <mesh position={[0.02, 1.3, 0.28]} rotation={[0, 0, 0.75]} castShadow>
            <boxGeometry args={[0.05, 1.05, 0.04]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.98, 0]}>
            <cylinderGeometry args={[0.265, 0.265, 0.07, 14]} />
            {glow}
          </mesh>
        </>
      )}
      {skin.style === "astro" && (
        <>
          <mesh position={[0, 1.72, 0]}>
            <sphereGeometry args={[0.31, 20, 16]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.25} metalness={0.2} />
          </mesh>
          <mesh position={[0, 1.73, -0.13]}>
            <sphereGeometry args={[0.22, 16, 12]} />
            <meshStandardMaterial
              color={skin.accent}
              metalness={1}
              roughness={0.12}
              emissive={skin.accent}
              emissiveIntensity={0.25}
            />
          </mesh>
          <mesh position={[0, 1.2, 0.32]} castShadow>
            <boxGeometry args={[0.46, 0.56, 0.24]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.4} />
          </mesh>
          {([-1, 1] as const).map((side) => (
            <mesh key={side} position={[side * 0.13, 0.9, 0.34]}>
              <cylinderGeometry args={[0.06, 0.09, 0.14, 10]} />
              <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={2} />
            </mesh>
          ))}
          <mesh position={[0, 1.02, 0]}>
            <cylinderGeometry args={[0.27, 0.27, 0.06, 14]} />
            <meshStandardMaterial color="#2563eb" />
          </mesh>
        </>
      )}
      {skin.style === "king" && (
        <>
          <mesh position={[0, 1.95, 0]}>
            <cylinderGeometry args={[0.21, 0.18, 0.13, 12, 1, true]} />
            <meshStandardMaterial
              color="#fde047"
              metalness={1}
              roughness={0.2}
              emissive="#f59e0b"
              emissiveIntensity={0.4}
              side={2}
            />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh
              key={i}
              position={[
                Math.cos((i / 6) * Math.PI * 2) * 0.2,
                2.07,
                Math.sin((i / 6) * Math.PI * 2) * 0.2,
              ]}
            >
              <coneGeometry args={[0.045, 0.14, 6]} />
              <meshStandardMaterial
                color="#fde047"
                metalness={1}
                roughness={0.2}
                emissive="#f59e0b"
                emissiveIntensity={0.4}
              />
            </mesh>
          ))}
          <mesh position={[0, 1.96, -0.2]}>
            <octahedronGeometry args={[0.055]} />
            {glow}
          </mesh>
          <group ref={cape} position={[0, 1.45, 0.24]}>
            <mesh position={[0, -0.5, 0.02]} castShadow>
              <boxGeometry args={[0.66, 1, 0.04]} />
              <meshStandardMaterial color={skin.accent} roughness={0.8} />
            </mesh>
          </group>
          <mesh position={[0, 1.45, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.08, 14]} />
            <meshStandardMaterial color="#fff7ed" roughness={0.9} />
          </mesh>
        </>
      )}
    </group>
  );
}
