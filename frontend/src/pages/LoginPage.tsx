import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';

export default function LoginPage() {
    const navigate = useNavigate();
    const [mode, setMode] = useState<'login' | 'signup'>('login');
    const [role, setRole] = useState<'customer' | 'merchant' | 'rider'>('customer');

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [showPass, setShowPass] = useState(false);

    const credentials = {
        customer: { user: 'customer_demo', pass: 'customer123' },
        merchant: { user: 'merchant_demo', pass: 'merchant123' },
        rider: { user: 'rider_demo', pass: 'rider123' }
    };

    const nameLabel = role === 'customer' ? 'Full Name' : 'Store Name';
    const namePlaceholder = role === 'customer' ? 'e.g. Rohit Sharma' : 'e.g. Sharma Fresh Mart';

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');

        if (mode === 'signup') {
            if (!displayName.trim()) {
                setErrorMsg(`Please enter your ${nameLabel}.`);
                return;
            }
            localStorage.setItem('hl_display_name', displayName.trim());
            localStorage.setItem('hl_role', role);
            localStorage.setItem('hl_username', username);
        } else {
            const validCreds = credentials[role];
            if (username !== validCreds.user || password !== validCreds.pass) {
                setErrorMsg('Invalid username or password for selected role.');
                return;
            }
            const defaultNames: Record<string, string> = {
                customer: 'Demo Customer',
                merchant: 'Demo Store',
                rider: 'Demo Rider'
            };
            localStorage.setItem('hl_display_name', defaultNames[role]);
            localStorage.setItem('hl_role', role);
            localStorage.setItem('hl_username', username);
        }

        if (role === 'customer') navigate('/customer');
        else if (role === 'merchant') navigate('/merchant');
        else navigate('/rider');
    };

    return (
        <div className="min-h-screen bg-deep-midnight flex items-center justify-center p-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-neon-pink/20 blur-[120px] rounded-full"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-electric-blue/20 blur-[120px] rounded-full"></div>
            </div>

            <div className="w-full max-w-6xl flex items-center gap-12 relative z-10">

                {/* Left Side Branding */}
                <div className="hidden md:flex flex-col justify-center flex-1 px-8 relative">
                    <h1 className="text-5xl lg:text-6xl font-extrabold text-white mb-8 leading-tight drop-shadow-lg">
                        Groceries delivered<br />in minutes.
                    </h1>
                    <div className="relative h-80 w-full mt-8">
                        <div className="absolute left-0 top-0 glass-card p-6 rounded-3xl transform -rotate-6 border-neon-pink/30 shadow-[0_0_30px_rgba(255,49,49,0.2)]">
                            <Logo size="lg" />
                            <p className="text-center font-bold mt-4 tracking-[0.2em] text-white/80">CORE_NETWORK</p>
                        </div>
                        <div className="absolute right-10 bottom-0 glass-card p-4 rounded-3xl transform rotate-6 border-electric-blue/30 shadow-[0_0_30px_rgba(79,172,254,0.2)]">
                            <div className="w-40 h-40 bg-white/5 rounded-2xl flex flex-col items-center justify-center text-center">
                                <span className="text-5xl mb-2">🥛</span>
                                <span className="text-sm font-bold text-electric-blue">ORGANIC MILK</span>
                            </div>
                        </div>
                        <div className="absolute top-[-20px] right-20 text-3xl animate-bounce">🍬</div>
                        <div className="absolute bottom-[-20px] left-1/3 text-3xl animate-pulse">🫐</div>
                    </div>
                </div>

                {/* Right Side Form */}
                <div className="w-full max-w-md mx-auto md:w-1/2">
                    <div className="glass-panel p-8 md:p-10 rounded-[2.5rem] relative shadow-2xl overflow-hidden border-2 border-transparent"
                        style={{ backgroundClip: 'padding-box, border-box', backgroundImage: 'linear-gradient(rgba(255,255,255,0.03), rgba(255,255,255,0.01)), linear-gradient(135deg, rgba(255,8,68,0.6), rgba(79,172,254,0.6))' }}>

                        <div className="text-center mb-8">
                            <Logo size="lg" animate />
                        </div>

                        {/* Login / Sign Up Toggle */}
                        <div className="flex bg-black/40 rounded-xl p-1 mb-5 border border-white/10">
                            {(['login', 'signup'] as const).map((m) => (
                                <button key={m} type="button"
                                    onClick={() => { setMode(m); setErrorMsg(''); }}
                                    className={`flex-1 py-2 text-sm font-bold capitalize rounded-lg transition-all ${mode === m
                                        ? 'bg-gradient-to-r from-[#ff0844] to-[#4facfe] text-white shadow-[0_0_10px_rgba(255,8,68,0.5)]'
                                        : 'text-slate-silver/50 hover:text-white'}`}>
                                    {m === 'login' ? 'Login' : 'Sign Up'}
                                </button>
                            ))}
                        </div>

                        {/* Role Selector */}
                        <div className="flex bg-black/40 rounded-xl p-1 mb-5 border border-white/10 relative z-20">
                            {(['customer', 'merchant', 'rider'] as const).map((r) => (
                                <button key={r} type="button" onClick={() => {
                                    setRole(r);
                                    if (mode === 'login') {
                                        setUsername(credentials[r].user);
                                        setPassword(credentials[r].pass);
                                    }
                                }}
                                    className={`flex-1 py-2 text-sm font-bold capitalize rounded-lg transition-all ${role === r
                                        ? 'bg-gradient-to-r from-[#ff0844] to-[#4facfe] text-white shadow-[0_0_10px_rgba(255,8,68,0.5)]'
                                        : 'text-slate-silver/50 hover:text-white'}`}>
                                    {r}
                                </button>
                            ))}
                        </div>

                        <form className="space-y-4" onSubmit={handleSubmit}>
                            {errorMsg && (
                                <div className="bg-[#ff0844]/20 border border-[#ff0844]/50 text-[#ff0844] text-sm p-3 rounded-xl text-center">
                                    {errorMsg}
                                </div>
                            )}

                            {/* Name / Store Name — only on Sign Up */}
                            {mode === 'signup' && (
                                <div>
                                    <label className="block text-sm text-slate-silver/80 mb-2">
                                        {nameLabel} <span className="text-[#ff0844]">*</span>
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-silver/50">
                                            {role === 'customer' ? '🧑' : '🏪'}
                                        </span>
                                        <input type="text" value={displayName}
                                            onChange={(e) => setDisplayName(e.target.value)}
                                            className="w-full bg-black/30 border border-white/20 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-[#4facfe] focus:ring-1 focus:ring-[#4facfe] transition-colors"
                                            placeholder={namePlaceholder} required />
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm text-slate-silver/80 mb-2">Username</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-silver/50">👤</span>
                                    <input type="text" value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        className="w-full bg-black/30 border border-white/20 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-electric-blue focus:ring-1 focus:ring-electric-blue transition-colors"
                                        placeholder={`e.g. ${credentials[role].user}`} />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm text-slate-silver/80 mb-2">Password</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-silver/50">🔑</span>
                                    <input type={showPass ? 'text' : 'password'} value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-black/30 border border-white/20 rounded-xl py-3 pl-10 pr-16 text-white focus:outline-none focus:border-electric-blue focus:ring-1 focus:ring-electric-blue transition-colors"
                                        placeholder={`e.g. ${credentials[role].pass}`} />
                                    <button type="button" onClick={() => setShowPass(p => !p)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-silver/60 hover:text-white transition-colors">
                                        {showPass ? 'hide' : 'show'}
                                    </button>
                                </div>
                            </div>

                            <button type="submit"
                                className="w-full py-4 mt-2 rounded-2xl font-bold text-lg text-white shadow-[0_0_20px_rgba(255,8,68,0.4)] hover:shadow-[0_0_30px_rgba(79,172,254,0.6)] transition-all bg-gradient-to-r from-[#ff0844] to-[#4facfe]">
                                {mode === 'login' ? 'Login' : 'Create Account'}
                            </button>
                        </form>

                        <div className="mt-6 flex items-center justify-center gap-4">
                            <div className="h-px bg-white/10 flex-1"></div>
                            <span className="text-sm text-slate-silver/50">or continue with</span>
                            <div className="h-px bg-white/10 flex-1"></div>
                        </div>

                        <div className="mt-4">
                            <button type="button" className="w-full py-3 rounded-2xl border border-white/20 bg-black/20 hover:bg-black/40 text-white font-medium flex items-center justify-center gap-2 transition-colors">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                </svg>
                                Continue with Google
                            </button>
                        </div>

                        <div className="mt-5 text-center text-sm">
                            <span className="text-slate-silver/60">
                                {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                            </span>
                            <button type="button"
                                onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setErrorMsg(''); }}
                                className="text-electric-blue font-medium hover:text-white hover:underline">
                                {mode === 'login' ? 'Create account' : 'Login'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
