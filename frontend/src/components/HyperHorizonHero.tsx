import { useRef, useState, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
    PerspectiveCamera,
    MeshTransmissionMaterial,
    Trail,
    Box,
    Cylinder,
    Environment,
    PresentationControls,
    BakeShadows,
    Float,
    Stars
} from '@react-three/drei';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';

// --- Sub-Components ---

const InfiniteGrid = () => {
    const gridRef = useRef<THREE.Group>(null!);
    const scrollSpeed = 0.5;

    useFrame((state) => {
        gridRef.current.position.z = (state.clock.elapsedTime * scrollSpeed) % 2;
    });

    return (
        <group ref={gridRef}>
            <gridHelper args={[100, 100, "#1e293b", "#0f172a"]} rotation={[0, 0, 0]} />
            <gridHelper args={[100, 100, "#1e293b", "#0f172a"]} position={[0, 0, -100]} />
        </group>
    );
};

const DataSpire = ({ position, delay }: { position: [number, number, number], delay: number }) => {
    const meshRef = useRef<THREE.Mesh>(null!);
    const [h, setH] = useState(0);

    useEffect(() => {
        const t = setTimeout(() => {
            setH(Math.random() * 5 + 2);
        }, delay * 1000);
        return () => clearTimeout(t);
    }, [delay]);

    useFrame(() => {
        if (h > 0) {
            meshRef.current.scale.y = THREE.MathUtils.lerp(meshRef.current.scale.y, h, 0.05);
        }
    });

    return (
        <mesh ref={meshRef} position={position} scale={[1, 0.1, 1]}>
            <boxGeometry args={[0.5, 1, 0.5]} />
            <MeshTransmissionMaterial
                thickness={0.2}
                roughness={0}
                transmission={1}
                ior={1.2}
                chromaticAberration={0.02}
                backside
                color="#60A5FA"
            />
        </mesh>
    );
};

const StorePin = ({ position, delay, active }: { position: [number, number, number], delay: number, active: boolean }) => {
    const meshRef = useRef<THREE.Mesh>(null!);
    const waveRef = useRef<THREE.Mesh>(null!);
    const [visible, setVisible] = useState(false);
    const [pulseScale, setPulseScale] = useState(1);

    useEffect(() => {
        if (active) {
            const timer = setTimeout(() => setVisible(true), delay * 1000);
            return () => clearTimeout(timer);
        }
    }, [active, delay]);

    useFrame((_state, delta) => {
        if (visible) {
            meshRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
            setPulseScale(s => s > 15 ? 1 : s + delta * 12);
            if (waveRef.current) {
                waveRef.current.scale.set(pulseScale, pulseScale, 1);
                (waveRef.current.material as THREE.MeshBasicMaterial).opacity = 1 - (pulseScale / 15);
            }
        }
    });

    return (
        <group position={position}>
            <mesh ref={meshRef} scale={[0, 0, 0]}>
                <sphereGeometry args={[0.3, 32, 32]} />
                <meshStandardMaterial color="#FF007A" emissive="#FF007A" emissiveIntensity={2} />
                <pointLight color="#FF007A" intensity={2} distance={5} />
            </mesh>
            {visible && (
                <mesh ref={waveRef} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[0.95, 1, 64]} />
                    <meshBasicMaterial color="#FF007A" transparent opacity={0.5} />
                </mesh>
            )}
        </group>
    );
};

const HeroLoop = ({ phase }: { phase: number }) => {
    const scooterRef = useRef<THREE.Group>(null!);
    const droneRef = useRef<THREE.Group>(null!);
    const particleRef = useRef<THREE.Points>(null!);
    const [scooterVisible, setScooterVisible] = useState(true);
    const [droneVisible, setDroneVisible] = useState(false);
    const [particleActive, setParticleActive] = useState(false);

    const particles = useMemo(() => {
        const p = new Float32Array(2000 * 3);
        const v = new Float32Array(2000 * 3);
        for (let i = 0; i < 2000; i++) {
            p[i * 3] = 0; p[i * 3 + 1] = 0; p[i * 3 + 2] = 0;
            v[i * 3] = (Math.random() - 0.5) * 2;
            v[i * 3 + 1] = (Math.random() - 0.5) * 2;
            v[i * 3 + 2] = Math.random() * 5 + 2; // Z-splash
        }
        return { p, v };
    }, []);

    useEffect(() => {
        if (phase === 1) {
            // Scooter Zoom
            setTimeout(() => {
                setScooterVisible(false);
                setParticleActive(true);
            }, 3000);
            setTimeout(() => {
                setParticleActive(false);
                setDroneVisible(true);
            }, 4500);
        }
    }, [phase]);

    useFrame((state, delta) => {
        if (scooterVisible) {
            scooterRef.current.position.z = THREE.MathUtils.lerp(scooterRef.current.position.z, 0, 0.05);
        }

        if (particleActive) {
            const positions = particleRef.current.geometry.attributes.position.array as Float32Array;
            for (let i = 0; i < 2000; i++) {
                positions[i * 3] += particles.v[i * 3] * delta * 10;
                positions[i * 3 + 1] += particles.v[i * 3 + 1] * delta * 10;
                positions[i * 3 + 2] += particles.v[i * 3 + 2] * delta * 10;
            }
            particleRef.current.geometry.attributes.position.needsUpdate = true;
        }

        if (droneVisible) {
            droneRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
            droneRef.current.position.y = 4 + Math.sin(state.clock.elapsedTime * 2) * 0.5;
            droneRef.current.rotation.z = Math.sin(state.clock.elapsedTime) * 0.1;
        }
    });

    return (
        <group position={[0, 0, 0]}>
            <group ref={scooterRef} position={[0, -0.3, -50]} visible={scooterVisible}>
                <Trail width={2} length={10} color="#60A5FA" attenuation={(t) => t * t}>
                    <mesh>
                        <capsuleGeometry args={[0.2, 0.6, 4, 8]} />
                        <meshStandardMaterial color="#ffffff" emissive="#60A5FA" emissiveIntensity={5} />
                    </mesh>
                </Trail>
            </group>

            <points ref={particleRef} visible={particleActive}>
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        args={[particles.p, 3]}
                    />
                </bufferGeometry>
                <pointsMaterial size={0.1} color="#ffffff" transparent opacity={0.8} />
            </points>

            <group ref={droneRef} position={[0, 4, 0]} scale={[0, 0, 0]} visible={droneVisible}>
                <Box args={[2.5, 0.15, 0.15]}>
                    <meshStandardMaterial color="#222" />
                </Box>
                <Box args={[0.15, 0.15, 2.5]}>
                    <meshStandardMaterial color="#222" />
                </Box>
                <Float speed={5} rotationIntensity={0.5} floatIntensity={0.5}>
                    {[[-1.2, 0.2, 1.2], [1.2, 0.2, 1.2], [-1.2, 0.2, -1.2], [1.2, 0.2, -1.2]].map((pos, i) => (
                        <group key={i} position={pos as [number, number, number]}>
                            <Cylinder args={[0.6, 0.6, 0.05, 32]}>
                                <meshStandardMaterial color="#60A5FA" transparent opacity={0.3} />
                            </Cylinder>
                        </group>
                    ))}
                </Float>
            </group>
        </group>
    );
};

// --- Main Hero ---

export default function HyperHorizonHero() {
    const [phase, setPhase] = useState(0);
    const navigate = useNavigate();

    const spires = useMemo(() => Array.from({ length: 20 }, (_, i) => ({
        position: [(Math.random() - 0.5) * 40, -0.4, (Math.random() - 0.5) * 40] as [number, number, number],
        delay: Math.random() * 5
    })), []);

    const pins = useMemo(() => Array.from({ length: 8 }, (_, i) => ({
        position: [(Math.random() - 0.5) * 30, -0.4, (Math.random() - 0.5) * 30] as [number, number, number],
        delay: Math.random() * 10
    })), []);

    useEffect(() => {
        setPhase(1);
    }, []);

    return (
        <div className="w-full h-screen bg-[#050505] relative overflow-hidden">
            <Canvas shadows dpr={[1, 2]}>
                <PerspectiveCamera makeDefault position={[0, 5, 15]} fov={45} />
                <fog attach="fog" args={["#8B5CF6", 10, 50]} />
                <color attach="background" args={["#050505"]} />

                <PresentationControls
                    global
                    rotation={[0, 0, 0]}
                    polar={[-Math.PI / 12, Math.PI / 12]}
                    azimuth={[-Math.PI / 12, Math.PI / 12]}
                >
                    <group position={[0, -1, 0]}>
                        <InfiniteGrid />
                        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

                        {spires.map((s, i) => <DataSpire key={i} {...s} />)}
                        {pins.map((p, i) => <StorePin key={i} {...p} active={true} />)}

                        <HeroLoop phase={phase} />
                    </group>
                </PresentationControls>

                <Environment preset="night" />
                <BakeShadows />
            </Canvas>

            {/* UI Overlay Layer */}
            <div className="absolute inset-0 z-[100] pointer-events-none flex flex-col items-center justify-center p-8">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 1, duration: 1 }}
                    className="text-center"
                >
                    <h1 className="text-white text-6xl md:text-9xl font-black italic tracking-tighter mb-8 bg-clip-text text-transparent bg-gradient-to-b from-white to-white/20 backdrop-blur-sm">
                        HyperLocal.
                    </h1>

                    <div className="w-full max-w-4xl mx-auto mt-8 px-4 pointer-events-auto">
                        <motion.div
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: "100%", opacity: 1 }}
                            transition={{ delay: 2, duration: 1 }}
                            className="glass-panel p-[1px] rounded-full bg-gradient-to-r from-[#FF007A] via-[#8B5CF6] to-[#60A5FA] shadow-[0_0_50px_rgba(139,92,246,0.3)]"
                        >
                            <div className="bg-[#050505]/60 backdrop-blur-2xl rounded-full px-12 py-6 flex items-center gap-6 border border-white/5">
                                <motion.div
                                    animate={{ opacity: [0.3, 1, 0.3] }}
                                    transition={{ duration: 2, repeat: Infinity }}
                                    className="w-3 h-3 rounded-full bg-[#FF007A] shadow-[0_0_15px_#FF007A]"
                                />
                                <input
                                    type="text"
                                    placeholder="SEARCH_LOGISTICS_NETWORK..."
                                    className="bg-transparent border-none outline-none text-white font-mono text-sm tracking-widest w-full placeholder:text-white/20"
                                />
                                <div className="h-6 w-px bg-white/10 mx-4"></div>
                                <motion.button
                                    whileHover={{ scale: 1.05, x: 5 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => navigate('/login')}
                                    className="font-black italic text-white text-lg whitespace-nowrap"
                                >
                                    GET STARTED →
                                </motion.button>
                            </div>
                        </motion.div>
                    </div>

                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 3 }}
                        className="mt-8 text-white/30 font-mono text-[10px] tracking-[1em] uppercase"
                    >
                        Infinite Mobility // Zero Friction
                    </motion.div>
                </motion.div>
            </div>
        </div>
    );
}
