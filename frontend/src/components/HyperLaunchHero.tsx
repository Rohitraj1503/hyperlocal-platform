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
    BakeShadows
} from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';

// --- Sub-Components ---

const ScannerLine = ({ active }: { active: boolean }) => {
    const meshRef = useRef<THREE.Mesh>(null!);

    useFrame((state) => {
        if (active) {
            meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 5;
        }
    });

    return (
        <mesh ref={meshRef} position={[0, 0, 8]}>
            <planeGeometry args={[20, 0.05]} />
            <meshBasicMaterial color="#60A5FA" transparent opacity={0.8} />
        </mesh>
    );
};

const SonarWave = ({ active }: { active: boolean }) => {
    const meshRef = useRef<THREE.Mesh>(null!);
    const [scale, setScale] = useState(1);

    useFrame((_state, delta) => {
        if (active) {
            meshRef.current.scale.set(scale, scale, 1);
            setScale(s => s > 20 ? 1 : s + delta * 15);
            const material = meshRef.current.material as THREE.MeshBasicMaterial;
            material.opacity = THREE.MathUtils.lerp(material.opacity, 0, 0.05);
            if (scale > 15) material.opacity = 0.5;
        }
    });

    return (
        <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]}>
            <ringGeometry args={[0.9, 1, 64]} />
            <meshBasicMaterial color="#FF007A" transparent opacity={0.5} />
        </mesh>
    );
};

const StoreNode = ({ position, delay, active }: { position: [number, number, number], delay: number, active: boolean }) => {
    const meshRef = useRef<THREE.Mesh>(null!);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (active) {
            const timer = setTimeout(() => setVisible(true), delay * 1000);
            return () => clearTimeout(timer);
        }
    }, [active, delay]);

    useFrame(() => {
        if (visible) {
            meshRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
        }
    });

    return (
        <mesh ref={meshRef} position={position} scale={[0, 0, 0]}>
            <sphereGeometry args={[0.2, 32, 32]} />
            <MeshTransmissionMaterial
                thickness={0.5}
                roughness={0.1}
                transmission={1}
                ior={1.2}
                chromaticAberration={0.02}
                backside
                color="#FF007A"
            />
            {visible && <pointLight color="#FF007A" intensity={1} distance={2} />}
        </mesh>
    );
};

const ScooterHero = ({ phase }: { phase: number }) => {
    const groupRef = useRef<THREE.Group>(null!);

    useFrame((state) => {
        if (phase === 3) {
            groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, 0, 0.05);
            groupRef.current.position.z = Math.sin(state.clock.elapsedTime * 2) * 0.5;
        }
    });

    return (
        <group ref={groupRef} position={[-15, -0.3, 0]}>
            <Trail width={1.5} length={8} color="#60A5FA" attenuation={(t) => t * t}>
                <mesh>
                    <capsuleGeometry args={[0.1, 0.4, 4, 8]} />
                    <meshStandardMaterial color="#ffffff" emissive="#60A5FA" emissiveIntensity={5} />
                </mesh>
            </Trail>
            <Box args={[0.4, 0.3, 0.8]} position={[0, 0.1, 0]}>
                <meshStandardMaterial color="#111" />
            </Box>
        </group>
    );
};

const DroneHero = ({ phase }: { phase: number }) => {
    const ref = useRef<THREE.Group>(null!);
    const rotorRef = useRef<THREE.Group>(null!);

    useFrame((state) => {
        if (phase >= 3) {
            ref.current.rotation.y += 0.01;
            rotorRef.current.rotation.y += 0.8;
            ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, 4 + Math.sin(state.clock.elapsedTime) * 0.5, 0.05);
        }
    });

    return (
        <group ref={ref} position={[0, 0, 0]} scale={[0, 0, 0]}>
            <Box args={[2, 0.1, 0.1]}>
                <meshStandardMaterial color="#222" />
            </Box>
            <Box args={[0.1, 0.1, 2]}>
                <meshStandardMaterial color="#222" />
            </Box>
            <group ref={rotorRef}>
                {[[-0.9, 0.1, 0.9], [0.9, 0.1, 0.9], [-0.9, 0.1, -0.9], [0.9, 0.1, -0.9]].map((pos, i) => (
                    <Cylinder key={i} args={[0.5, 0.5, 0.05, 32]} position={pos as [number, number, number]}>
                        <meshStandardMaterial color="#60A5FA" transparent opacity={0.3} />
                    </Cylinder>
                ))}
            </group>
            {phase === 3 && <PackageStream />}
        </group>
    );
};

const PackageStream = () => {
    const ref = useRef<THREE.Group>(null!);
    return (
        <group ref={ref}>
            <Package delay={0} />
            <Package delay={0.5} />
            <Package delay={1} />
        </group>
    );
};

const Package = ({ delay }: { delay: number }) => {
    const ref = useRef<THREE.Mesh>(null!);
    const [dropped, setDropped] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setDropped(true), 4000 + delay * 1000);
        return () => clearTimeout(t);
    }, [delay]);

    useFrame((state) => {
        if (dropped) {
            ref.current.position.y -= 0.15;
            if (ref.current.position.y < -4.2) {
                ref.current.position.y = -4.2;
                // Bounce logic
                ref.current.scale.y = 1 + Math.sin(state.clock.elapsedTime * 20) * 0.2;
            }
        }
    });

    return (
        <mesh ref={ref} position={[0, -0.5, 0]}>
            <boxGeometry args={[0.4, 0.4, 0.4]} />
            <meshStandardMaterial color="#8B5CF6" emissive="#8B5CF6" emissiveIntensity={0.5} />
        </mesh>
    );
};

const ParticleMorph = ({ active }: { active: boolean }) => {
    const points = useMemo(() => {
        const p = new Float32Array(800 * 3);
        for (let i = 0; i < 800; i++) {
            p[i * 3] = (Math.random() - 0.5) * 10;
            p[i * 3 + 1] = (Math.random() - 0.5) * 10;
            p[i * 3 + 2] = (Math.random() - 0.5) * 10;
        }
        return p;
    }, []);

    const ref = useRef<THREE.Points>(null!);
    useFrame(() => {
        if (active) {
            ref.current.rotation.y += 0.05;
            ref.current.scale.lerp(new THREE.Vector3(0.1, 8, 0.1), 0.05); // Vortex shape
        }
    });

    return (
        <points ref={ref} visible={active}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    args={[points, 3]}
                />
            </bufferGeometry>
            <pointsMaterial size={0.08} color="#ffffff" transparent opacity={0.8} />
        </points>
    );
};


// --- Main Scene ---

const Scene = ({ step }: { step: number }) => {
    const nodes = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
        position: [Math.sin(i * 0.5) * 6, -0.4, Math.cos(i * 0.5) * 6] as [number, number, number],
        delay: i * 0.1
    })), []);

    return (
        <>
            <color attach="background" args={["#050505"]} />
            <PerspectiveCamera makeDefault position={[0, 4, 12]} fov={40} />
            <fog attach="fog" args={["#050505", 8, 20]} />
            <ambientLight intensity={0.4} />
            <pointLight position={[10, 10, 10]} intensity={2} color="#60A5FA" />

            <PresentationControls
                global
                rotation={[0, 0, 0]}
                polar={[-Math.PI / 10, Math.PI / 10]}
                azimuth={[-Math.PI / 10, Math.PI / 10]}
            >
                <group position={[0, -1, 0]}>
                    <gridHelper args={[30, 60, "#1e293b", "#0f172a"]} position={[0, -0.5, 0]} />

                    {step >= 1 && <ScannerLine active={step === 1} />}
                    {step >= 2 && <SonarWave active={step === 2} />}
                    {step >= 2 && nodes.map((n, i) => <StoreNode key={i} {...n} active={step >= 2} />)}

                    {step === 3 && (
                        <>
                            <ScooterHero phase={3} />
                            <ParticleMorph active={true} />
                            <DroneHero phase={3} />
                        </>
                    )}
                </group>
            </PresentationControls>

            <Environment preset="night" />
            <BakeShadows />
        </>
    );
};

export default function HyperLaunchHero() {
    const [step, setStep] = useState(0);
    const [showUI, setShowUI] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const runSequence = async () => {
            setStep(1); // Dark Origin
            await new Promise(r => setTimeout(r, 2500));
            setStep(2); // Grid Pulse
            await new Promise(r => setTimeout(r, 2500));
            setStep(3); // Story Loop (Morph)
            await new Promise(r => setTimeout(r, 8000));
            setShowUI(true); // Final Reveal
        };
        runSequence();
    }, []);

    return (
        <div className="w-full h-screen bg-[#050505] relative overflow-hidden">
            <Canvas shadows dpr={[1, 2]}>
                <Scene step={step} />
            </Canvas>

            {/* Step 1 Overlay */}
            <AnimatePresence>
                {step === 1 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none"
                    >
                        <motion.div
                            animate={{ opacity: [0.5, 1, 0.5] }}
                            transition={{ duration: 0.2, repeat: Infinity }}
                            className="font-mono text-[#60A5FA] text-xs tracking-[0.5em] uppercase"
                        >
                            INITIALIZING_HYPERLOCAL_NETWORK...
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Final UI Reveal */}
            <AnimatePresence>
                {showUI && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="absolute inset-0 z-[100] flex flex-col items-center justify-center p-8 bg-black/40 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ y: 50, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.5, duration: 0.8 }}
                            className="text-center"
                        >
                            <h1 className="text-white text-5xl md:text-8xl font-black italic tracking-tighter mb-4 leading-tight">
                                Groceries delivered<br />in minutes.
                            </h1>
                            <div className="w-full max-w-xl mx-auto mt-12">
                                <motion.div
                                    initial={{ scale: 0.9, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ delay: 1, duration: 0.5 }}
                                    className="glass-panel p-[1px] rounded-full bg-gradient-to-r from-[#FF007A] to-[#8B5CF6]"
                                >
                                    <div className="bg-[#050505]/80 backdrop-blur-xl rounded-full px-8 py-5 flex items-center justify-center gap-4 border border-white/10">
                                        <span className="text-white/40 font-mono text-sm uppercase">SEARCH_ANYTHING_NEAR_YOU</span>
                                        <div className="h-4 w-px bg-white/10"></div>
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={() => navigate('/login')}
                                            className="font-black italic text-[#FF007A] text-sm pointer-events-auto"
                                        >
                                            GET STARTED →
                                        </motion.button>
                                    </div>
                                </motion.div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
