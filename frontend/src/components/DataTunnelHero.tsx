import { useRef, useState, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
    PerspectiveCamera,
    Box,
    Environment,
    BakeShadows,
    Float,
    Html,
    Sphere
} from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';

// --- Sub-Components ---

const WarpGrid = ({ stage }: { stage: number }) => {
    const gridRef = useRef<THREE.Group>(null!);
    const [scale, setScale] = useState(0);

    useFrame((state) => {
        if (stage === 1) {
            // Implosion to Explosion
            const s = Math.max(0, THREE.MathUtils.lerp(scale, state.clock.elapsedTime < 0.5 ? 0.1 : 1, 0.1));
            setScale(s);
            gridRef.current.scale.set(s, s, s);
        }

        if (stage === 2) {
            // Speed Warp
            gridRef.current.position.z = (state.clock.elapsedTime * 100) % 50;
        }

        if (stage >= 3) {
            // Braking
            gridRef.current.position.z = THREE.MathUtils.lerp(gridRef.current.position.z, 0, 0.1);
        }
    });

    return (
        <group ref={gridRef}>
            <gridHelper args={[100, 100, "#00E0FF", "#002040"]} />
            <gridHelper args={[100, 100, "#00E0FF", "#002040"]} position={[0, 0, -100]} />
        </group>
    );
};

const LightStreaks = ({ active }: { active: boolean }) => {
    const count = 150;
    const lines = useMemo(() => Array.from({ length: count }, () => ({
        pos: [(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, -Math.random() * 100] as [number, number, number],
        speed: Math.random() * 5 + 2
    })), []);

    const ref = useRef<THREE.Group>(null!);
    useFrame((_state, delta) => {
        if (active) {
            ref.current.children.forEach((child, i) => {
                child.position.z += lines[i].speed * delta * 150;
                if (child.position.z > 20) child.position.z = -80;
            });
        }
    });

    return (
        <group ref={ref} visible={active}>
            {lines.map((l, i) => (
                <mesh key={i} position={l.pos}>
                    <boxGeometry args={[0.01, 0.01, 10]} />
                    <meshBasicMaterial color="#FF007A" transparent opacity={0.4} />
                </mesh>
            ))}
        </group>
    );
};

const Shockwave = ({ active }: { active: boolean }) => {
    const ref = useRef<THREE.Mesh>(null!);
    const [scale, setScale] = useState(1);

    useFrame((_state, delta) => {
        if (active) {
            setScale(s => s + delta * 40);
            ref.current.scale.set(scale, scale, 1);
            const material = ref.current.material as THREE.MeshBasicMaterial;
            material.opacity = Math.max(0, 1 - scale / 20);
        }
    });

    return (
        <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]} visible={active}>
            <ringGeometry args={[0.9, 1, 128]} />
            <meshBasicMaterial color="#8B5CF6" transparent opacity={1} />
        </mesh>
    );
};

const PackageNode = ({ position, delay, active }: { position: [number, number, number], delay: number, active: boolean }) => {
    const ref = useRef<THREE.Mesh>(null!);
    const [landed, setLanded] = useState(false);

    useEffect(() => {
        if (active) {
            const t = setTimeout(() => setLanded(true), delay * 1000);
            return () => clearTimeout(t);
        }
    }, [active, delay]);

    useFrame((state) => {
        if (landed) {
            ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, -0.2, 0.2);
            ref.current.scale.y = 1 + Math.sin(state.clock.elapsedTime * 20) * 0.1 * (ref.current.position.y > -0.25 ? 0 : 1);
        }
    });

    return (
        <mesh ref={ref} position={position} scale={[1, 1, 1]}>
            <Box args={[0.4, 0.4, 0.4]}>
                <meshStandardMaterial color="#FF007A" emissive="#FF007A" emissiveIntensity={0.5} />
            </Box>
            <Html distanceFactor={10} position={[0, 0.5, 0]}>
                <div className="text-[8px] font-mono text-[#00E0FF] whitespace-nowrap opacity-50 bg-black/80 px-1">
                    NODE_ARRIVED: {Math.floor(Math.random() * 1000)}
                </div>
            </Html>
        </mesh>
    );
};



// --- Main Scene ---

const Scene = ({ stage }: { stage: number }) => {
    const { camera } = useThree();

    useEffect(() => {
        const perspectiveCamera = camera as THREE.PerspectiveCamera;
        if (stage === 2) {
            perspectiveCamera.fov = 90; // Fisheye warp
            perspectiveCamera.updateProjectionMatrix();
        } else {
            perspectiveCamera.fov = 45;
            perspectiveCamera.updateProjectionMatrix();
        }
    }, [stage, camera]);

    return (
        <>
            <PerspectiveCamera makeDefault position={[0, 2, 8]} fov={45} />
            <color attach="background" args={["#000000"]} />
            {stage >= 1 && <WarpGrid stage={stage} />}
            <LightStreaks active={stage === 2} />

            {stage === 2 && (
                <Float speed={10} rotationIntensity={2} floatIntensity={1}>
                    <group position={[0, 0, -5]}>
                        <Sphere args={[0.2, 16, 16]}>
                            <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
                        </Sphere>
                        <pointLight color="#FF007A" intensity={10} distance={5} />
                    </group>
                </Float>
            )}

            {stage >= 3 && (
                <group position={[0, 0, 0]}>
                    <Shockwave active={stage === 3} />
                    <PackageNode position={[-2, 5, -2]} delay={0.1} active={true} />
                    <PackageNode position={[0, 6, -3]} delay={0.3} active={true} />
                    <PackageNode position={[2, 4, -1]} delay={0.5} active={true} />
                </group>
            )}

            <Environment preset="night" />
            <BakeShadows />
        </>
    );
};

export default function DataTunnelHero() {
    const [stage, setStage] = useState(0);
    const [bloom, setBloom] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const sequence = async () => {
            // Ignition
            setStage(1);
            await new Promise(r => setTimeout(r, 1000));

            // Fast Forward (Warp)
            setStage(2);
            await new Promise(r => setTimeout(r, 2000));

            // Hard Braking
            setBloom(true);
            setTimeout(() => setBloom(false), 500);
            setStage(3);
            await new Promise(r => setTimeout(r, 1500));

            // Navigate to Main Login System
            navigate('/login');
        };
        sequence();
    }, [navigate]);

    return (
        <div className="w-full h-screen bg-black relative overflow-hidden font-sans">
            <Canvas dpr={[1, 2]}>
                <Scene stage={stage} />
            </Canvas>

            {/* Stage 1-3 HUD Text */}
            {stage > 0 && stage < 4 && (
                <div className="absolute top-8 left-8 p-4 z-50 pointer-events-none border-l-2 border-[#00E0FF]">
                    <div className="font-mono text-[10px] text-[#00E0FF] tracking-[0.5em] uppercase animate-pulse">
                        {stage === 1 ? 'INITIATING_SINGULARITY...' : stage === 2 ? 'FAST_FORWARD_LINK_ACTIVE' : 'TARGET_NODE_REACHED'}
                    </div>
                    <div className="text-white/20 font-mono text-[8px] mt-1 tracking-widest uppercase">
                        Protocol: HyperLocal_Sync_v5.2
                    </div>
                </div>
            )}

            {/* Bloom Flash Overlay */}
            <AnimatePresence>
                {bloom && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-white z-[200] pointer-events-none mix-blend-screen"
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
