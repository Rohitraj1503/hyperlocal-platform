import { motion } from 'framer-motion';

interface LogoProps {
    size?: 'sm' | 'md' | 'lg';
    grayscale?: boolean;
    animate?: boolean;
}

export default function Logo({ size = 'md', grayscale = false, animate = false }: LogoProps) {
    const sizes = {
        sm: 'h-12 md:h-14',
        md: 'h-20 md:h-24',
        lg: 'h-32 md:h-40'
    };

    const containerAnimations = animate ? {
        animate: {
            scale: [1, 1.05, 1],
            filter: [
                'drop-shadow(0 0 10px rgba(138, 43, 226, 0.3))',
                'drop-shadow(0 0 25px rgba(138, 43, 226, 0.6))',
                'drop-shadow(0 0 10px rgba(138, 43, 226, 0.3))'
            ]
        },
        transition: {
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut"
        }
    } : {};

    return (
        <motion.div
            className={`inline-flex items-center justify-center p-2 rounded-2xl transition-all duration-300 group`}
            animate={animate ? (containerAnimations.animate as any) : undefined}
            transition={animate ? (containerAnimations.transition as any) : undefined}
        >
            <img
                src="/logo.png"
                alt="HyperLocal Logo"
                className={`${sizes[size]} w-auto object-contain ${grayscale ? 'grayscale opacity-80 contrast-125' : ''} group-hover:drop-shadow-[0_0_15px_#FF3131] transition-all duration-300`}
            />
        </motion.div>
    );
}
