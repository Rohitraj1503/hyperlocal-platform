import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Settings, HelpCircle, Shield, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createClient } from '@supabase/supabase-js';

// Temporary inline supabase init
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder';
const supabase = createClient(supabaseUrl, supabaseKey);

interface ProfileDropdownProps {
    role: string;
}

export default function ProfileDropdown({ role }: ProfileDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    // Handle outside click to close
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleLogout = async () => {
        setIsOpen(false);

        // 1. Add shutdown overlay to body
        const overlay = document.createElement('div');
        overlay.className = 'fixed inset-0 z-[9999] bg-black animate-system-shutdown pointer-events-none flex items-center justify-center';

        const glitchText = document.createElement('div');
        glitchText.className = 'text-[#FF007A] font-mono text-xl tracking-widest uppercase opacity-80';
        glitchText.innerText = 'System_Shutdown...';
        overlay.appendChild(glitchText);

        document.body.appendChild(overlay);

        // 2. Perform logout
        await supabase.auth.signOut();
        localStorage.clear();

        // 3. Wait for animation, then redirect and clean up
        setTimeout(() => {
            navigate('/');
            setTimeout(() => {
                document.body.removeChild(overlay);
            }, 100);
        }, 1000);
    };

    // Read user identity from localStorage (set at login/signup)
    let displayName = localStorage.getItem('hl_display_name') || 'Guest User';
    let storedRole = localStorage.getItem('hl_role') || role.toLowerCase();
    let username = localStorage.getItem('hl_username') || '';

    // Handle cross-portal navigation mismatches gracefully (Visually force correct demo mapping if users swap URLs manually)
    // We do NOT save this to localStorage, to avoid permanently overwriting custom merchant names like 'xaxa'.
    if (role === 'CUSTOMER' && storedRole !== 'customer') {
        storedRole = 'customer';
        displayName = 'Demo Customer';
        username = 'customer_demo';
    } else if (role === 'MERCHANT_PRO' && storedRole !== 'merchant') {
        storedRole = 'merchant';
        displayName = 'Demo Store';
        username = 'merchant_demo';
    } else if (role === 'ELITE PARTNER' && storedRole !== 'rider') {
        storedRole = 'rider';
        displayName = 'Demo Rider';
        username = 'rider_demo';
    }

    return (
        <div className="relative z-50" ref={dropdownRef}>
            {/* Trigger Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative group w-10 h-10 rounded-full bg-gradient-to-tr from-[#0b0212] to-[#1a1a1a] border border-[#8B5CF6]/40 flex items-center justify-center hover:border-[#FF007A] transition-colors overflow-hidden"
            >
                <div className="absolute inset-0 bg-[#8B5CF6]/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                <User size={18} className="text-[#E2E8F0] group-hover:text-white transition-colors relative z-10" />
                <div className="absolute inset-0 shadow-[0_0_15px_rgba(139,92,246,0.3)] group-hover:shadow-[0_0_20px_rgba(255,0,122,0.5)] transition-shadow rounded-full z-0" />
            </button>

            {/* Dropdown Menu */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="absolute right-0 mt-3 w-64 rounded-2xl border border-[#8B5CF6]/40 bg-[#0b0212]/90 backdrop-blur-xl shadow-[0_10px_40px_rgba(0,0,0,0.8),0_0_20px_rgba(139,92,246,0.15)] overflow-hidden z-50 origin-top-right"
                    >
                        {/* Header / User Info */}
                        <div className="p-4 border-b border-white/5 bg-white/[0.02]">
                            <div className="flex flex-col gap-1">
                                <span className="text-white font-bold text-base flex items-center gap-2">
                                    {storedRole === 'merchant' ? '🏪' : storedRole === 'rider' ? '🛵' : '🧑'} {displayName}
                                </span>
                                {username && (
                                    <span className="text-xs text-slate-silver/50">@{username}</span>
                                )}
                                <span className="text-[10px] font-mono tracking-wider text-[#FF007A] font-bold px-2 py-0.5 bg-[#FF007A]/10 rounded border border-[#FF007A]/30 self-start mt-1">
                                    [{storedRole}]
                                </span>
                            </div>
                        </div>

                        {/* Menu Links */}
                        <div className="p-2 flex flex-col gap-1">
                            <button className="flex items-center gap-3 px-3 py-2 text-sm text-[#E2E8F0]/80 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left w-full group">
                                <Settings size={16} className="text-[#8B5CF6] group-hover:text-[#FF007A] transition-colors" />
                                Manage Account
                            </button>
                            <button className="flex items-center gap-3 px-3 py-2 text-sm text-[#E2E8F0]/80 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left w-full group">
                                <HelpCircle size={16} className="text-[#8B5CF6] group-hover:text-[#FF007A] transition-colors" />
                                Support
                            </button>
                            <button className="flex items-center gap-3 px-3 py-2 text-sm text-[#E2E8F0]/80 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left w-full group">
                                <Shield size={16} className="text-[#8B5CF6] group-hover:text-[#FF007A] transition-colors" />
                                Security
                            </button>
                        </div>

                        {/* Logout Footer */}
                        <div className="p-2 border-t border-white/5 bg-red-900/10">
                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium w-full rounded-lg transition-all text-left bg-transparent hover:bg-gradient-to-r hover:from-[#FF0844]/20 hover:to-transparent group relative overflow-hidden"
                            >
                                {/* Subtle pulse behind icon */}
                                <div className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#FF0844]/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity" />

                                <LogOut size={16} className="text-[#FF0844] relative z-10" />
                                <span className="bg-clip-text text-transparent bg-gradient-to-r from-red-400 to-[#FF0844] group-hover:text-white transition-colors relative z-10 w-full">
                                    Disconnect Session
                                </span>
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
