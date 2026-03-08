import { useState, useEffect, useRef, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import Logo from '../components/Logo';
import ProfileDropdown from '../components/ProfileDropdown';
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';


const pickupIcon = new L.DivIcon({
    className: 'bg-transparent border-none',
    html: `<div class="flex flex-col items-center"><div class="w-8 h-8 rounded-full bg-[#111] border-2 border-[#8B5CF6] flex items-center justify-center shadow-[0_0_15px_rgba(139,92,246,0.6)]"><span class="text-xs">🏪</span></div><span class="text-[8px] font-black mt-1 text-[#8B5CF6] uppercase tracking-wider whitespace-nowrap drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">Pickup</span></div>`,
    iconSize: [40, 50],
    iconAnchor: [20, 25],
});

const dropoffIcon = new L.DivIcon({
    className: 'bg-transparent border-none',
    html: `<div class="flex flex-col items-center"><div class="w-8 h-8 rounded-full bg-[#111] border-2 border-[#00D2FF] flex items-center justify-center shadow-[0_0_15px_rgba(0,210,255,0.6)]"><span class="text-xs">🏠</span></div><span class="text-[8px] font-black mt-1 text-[#00D2FF] uppercase tracking-wider whitespace-nowrap drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">Drop-off</span></div>`,
    iconSize: [40, 50],
    iconAnchor: [20, 25],
});

// Supabase Init
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder';
const supabase = createClient(supabaseUrl, supabaseKey);

export default function RiderDispatch() {
    const [isActive, setIsActive] = useState<boolean>(false);
    const [orderState, setOrderState] = useState<'idle' | 'new_task' | 'assigned' | 'verifying_pickup' | 'picked_up' | 'verifying_dropoff' | 'delivered'>('idle');
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [cameraError, setCameraError] = useState<string | null>(null);

    // Native camera refs
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const [isUploading, setIsUploading] = useState(false);
    const [incomingOrder, setIncomingOrder] = useState<any>(null);
    const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
    const [isAlerting, setIsAlerting] = useState(false);

    // Real-time Supabase Listener
    useEffect(() => {
        if (!isActive || orderState !== 'idle') return;

        const subscription = supabase
            .channel('orders-realtime')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'orders', filter: 'status=eq.pending' },
                (payload) => {
                    console.log('Dispatch Received:', payload.new);
                    setIncomingOrder(payload.new);
                    setIsAlerting(true);
                    setOrderState('new_task');

                    // Stop alerting after 3s
                    setTimeout(() => setIsAlerting(false), 3000);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, [isActive, orderState]);

    // Auto-start camera when verification modal opens
    useEffect(() => {
        const isVerifying = orderState === 'verifying_pickup' || orderState === 'verifying_dropoff';
        if (isVerifying && !capturedImage) {
            startCamera();
        } else if (!isVerifying) {
            stopCamera();
        }
        return () => { stopCamera(); };
    }, [orderState]);

    const startCamera = async () => {
        setCameraError(null);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
                audio: false
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.play();
            }
        } catch (err: any) {
            setCameraError(err?.message || 'Camera access denied');
        }
    };

    const stopCamera = () => {
        streamRef.current?.getTracks().forEach(t => t.stop());
        streamRef.current = null;
    };

    const capture = useCallback(() => {
        if (!videoRef.current || !canvasRef.current) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        canvas.getContext('2d')?.drawImage(video, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setCapturedImage(dataUrl);
        stopCamera();
    }, []);

    const handleVerifySubmit = async () => {
        if (!capturedImage) return;
        setIsUploading(true);

        const riderName = localStorage.getItem('hl_display_name') || 'rider';
        const phase = orderState === 'verifying_pickup' ? 'pickup' : 'dropoff';
        const newStatus = phase === 'pickup' ? 'picked_up' : 'delivered';
        const fileName = `${phase}_${riderName.replace(/\s+/g, '_')}_${Date.now()}.jpg`;

        try {
            // ── Step 1: Convert data URL to Blob (highly compatible) ──
            const base64 = capturedImage.split(',')[1];
            const binary = atob(base64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            const blob = new Blob([bytes], { type: 'image/jpeg' });

            // ── Step 2: Upload to Supabase Storage ──
            const { error: storageErr } = await supabase.storage
                .from('verifications')
                .upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });

            if (storageErr) {
                console.error('Storage upload failed:', storageErr.message);
                alert(`Upload Failed: ${storageErr.message}. Make sure the "verifications" bucket is public and exists.`);
                // We continue so the order status still updates
            }

            // ── Step 3: Save record to DB (Best effort) ──
            try {
                await supabase.from('verifications').insert([{
                    rider_name: riderName,
                    order_id: currentOrderId,
                    phase,
                    file_name: fileName,
                    created_at: new Date().toISOString(),
                }]);
            } catch (e) {
                console.warn('DB record failed (ignoring):', e);
            }

            // ── Step 4: Update Order Status ──
            if (currentOrderId) {
                const { error: orderErr } = await supabase
                    .from('orders')
                    .update({ status: newStatus, rider_name: riderName })
                    .eq('id', currentOrderId);
                
                if (orderErr) {
                    console.error('Status update failed:', orderErr.message);
                    alert(`Status Update Failed: ${orderErr.message}`);
                    setIsUploading(false);
                    return;
                }
            }
        } catch (err: any) {
            console.error('Verification error:', err);
            alert(`Process Error: ${err.message || 'Unknown error'}`);
        } finally {
            // Always advance the UI state regardless of Supabase result
            setCapturedImage(null);
            setIsUploading(false);
            if (orderState === 'verifying_pickup') {
                setOrderState('picked_up');
            } else if (orderState === 'verifying_dropoff') {
                setOrderState('delivered');
                setTimeout(() => { setOrderState('idle'); setCurrentOrderId(null); }, 3000);
            }
        }
    };


    return (
        <div className="min-h-screen bg-[#050505] text-white font-sans overflow-y-auto relative flex flex-col">
            
            {/* Background Glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[500px] bg-gradient-to-b from-[#8B5CF6]/10 via-[#FF007A]/5 to-transparent blur-[100px] pointer-events-none -z-10" />

            {/* Header Area */}
            <header className="px-6 py-4 flex justify-between items-center z-20 sticky top-0 bg-[#050505]/80 backdrop-blur-xl border-b border-white/5">
                <div className="flex items-center gap-10">
                    <Logo size="sm" />
                    
                    {/* Status Toggle Pill */}
                    <div className="flex items-center bg-[#111] border border-white/10 rounded-full p-1 shadow-inner">
                        <button
                            onClick={() => setIsActive(true)}
                            className={`px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest uppercase transition-all duration-300 ${isActive ? 'bg-gradient-to-r from-[#4F46E5] to-[#FF007A] text-white shadow-[0_0_15px_rgba(255,0,122,0.5)]' : 'text-[#64748B] hover:text-white'}`}
                        >
                            Online
                        </button>
                        <button
                            onClick={() => {
                                setIsActive(false);
                                setOrderState('idle'); // clear states on offline
                            }}
                            className={`px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest uppercase transition-all duration-300 ${!isActive ? 'bg-[#222] text-white shadow-md' : 'text-[#64748B] hover:text-white'}`}
                        >
                            Offline
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <button className="w-10 h-10 rounded-full bg-[#111] border border-white/10 flex items-center justify-center text-[#94A3B8] hover:text-white transition-colors relative">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
                        {isActive && <div className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#FF007A] border border-[#111]"></div>}
                    </button>
                    
                    {/* Interactive Profile Dropdown */}
                    <ProfileDropdown role="ELITE PARTNER" />
                </div>
            </header>

            <main className="flex-1 w-full max-w-7xl mx-auto px-6 pb-12 pt-8 z-10 flex flex-col gap-8">
                
                {/* Hero Section */}
                <div className="text-center w-full mb-4">
                    <h1 className="text-5xl md:text-6xl font-black tracking-tighter mb-4 text-white">
                        Deliver smarter.<br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-[#94A3B8]">Earn faster.</span>
                    </h1>
                    <p className="text-[#64748B] tracking-[0.3em] text-xs font-bold uppercase drop-shadow-md">Ready to roll?</p>
                </div>

                {/* Top Metrics Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Extra Earnings Card */}
                    <div className="bg-[#111] border border-white/5 rounded-3xl p-6 flex flex-col justify-end relative overflow-hidden group hover:border-white/10 transition-colors">
                        <div className="absolute top-6 left-6 w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-2xl">
                            🥛
                        </div>
                        <div className="mt-14">
                            <p className="text-[10px] text-[#94A3B8] font-black uppercase tracking-widest mb-1">Total Earnings Today</p>
                            <p className="text-4xl font-black tracking-tight text-white">₹158.50</p>
                        </div>
                        {/* subtle glow */}
                        <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-[#4F46E5]/10 rounded-full blur-2xl group-hover:bg-[#4F46E5]/20 transition-all"></div>
                    </div>

                    {/* Completed Orders Card */}
                    <div className="bg-[#111] border border-white/5 rounded-3xl p-6 flex flex-col justify-end relative overflow-hidden group hover:border-white/10 transition-colors">
                        <div className="absolute top-6 left-6 w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-2xl">
                            🛍️
                        </div>
                        <div className="mt-14 flex flex-col items-center mb-2">
                            <p className="text-[10px] text-[#94A3B8] font-black uppercase tracking-widest mb-2">Completed Orders</p>
                            <p className="text-5xl font-black tracking-tighter text-white">23</p>
                        </div>
                    </div>

                    {/* Next Delivery ETA Card */}
                    <div className="bg-[#111] border border-white/5 rounded-3xl p-6 relative overflow-hidden group hover:border-white/10 transition-colors flex justify-between items-center">
                        <div>
                            <p className="text-[10px] text-[#94A3B8] font-black uppercase tracking-widest mb-4">Next Delivery ETA</p>
                            <div className="flex items-center gap-2">
                                {/* soundwave mock */}
                                <div className="flex gap-1 items-center h-4">
                                    {isActive && orderState !== 'idle' ? (
                                        <>
                                            <div className="w-1 h-3 bg-[#8B5CF6] rounded-full animate-pulse"></div>
                                            <div className="w-1 h-4 bg-[#FF007A] rounded-full animate-pulse delay-75"></div>
                                            <div className="w-1 h-2 bg-[#8B5CF6] rounded-full animate-pulse delay-150"></div>
                                            <div className="w-1 h-3 bg-[#FF007A] rounded-full animate-pulse delay-300"></div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="w-1 h-1 bg-[#64748B] rounded-full opacity-50"></div>
                                            <div className="w-1 h-1 bg-[#64748B] rounded-full opacity-50"></div>
                                            <div className="w-1 h-1 bg-[#64748B] rounded-full opacity-50"></div>
                                            <div className="w-1 h-1 bg-[#64748B] rounded-full opacity-50"></div>
                                        </>
                                    )}
                                </div>
                            </div>
                            <p className={`text-4xl font-black tracking-tight mt-2 ${!isActive ? 'text-[#64748B]' : 'text-white'}`}>
                                {!isActive ? '00' : (orderState !== 'idle' ? '12' : '--')} <span className="text-xl font-bold text-[#94A3B8]">min</span>
                            </p>
                        </div>
                        
                        <div className="relative w-20 h-20 flex items-center justify-center">
                            {/* Circular progress SVG */}
                            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="45" fill="none" stroke="#222" strokeWidth="6" />
                                <circle cx="50" cy="50" r="45" fill="none" stroke={isActive && orderState !== 'idle' ? "url(#etaGrad)" : "#333"} strokeWidth="6" strokeDasharray="283" strokeDashoffset={isActive && orderState !== 'idle' ? "40" : "283"} strokeLinecap="round" className="transition-all duration-1000" />
                                <defs>
                                    <linearGradient id="etaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#4F46E5" />
                                        <stop offset="100%" stopColor="#FF007A" />
                                    </linearGradient>
                                </defs>
                            </svg>
                            <div className="absolute top-1 -right-2 bg-[#111] text-[#94A3B8] text-[8px] font-bold px-1 rounded uppercase">Timer</div>
                            <span className={`text-xl ${isActive && orderState !== 'idle' ? 'text-[#8B5CF6]' : 'text-[#64748B] opacity-50 grayscale'}`}>🚲</span>
                        </div>
                    </div>
                </div>

                {/* 3-Column Dashboard Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
                    
                    {/* Column 1: Active Delivery */}
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-2 mb-2">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00D2FF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
                            <h2 className="text-[11px] font-black text-[#94A3B8] uppercase tracking-[0.2em]">Active Delivery</h2>
                        </div>
                        
                        <div className="bg-[#111] border border-white/5 rounded-3xl overflow-hidden flex flex-col h-[400px]">
                            {/* Map Area */}
                            <div className="h-[250px] relative w-full border-b border-white/5 z-0">
                                <MapContainer 
                                    center={[13.087, 80.215]} 
                                    zoom={14} 
                                    zoomControl={false}
                                    className="w-full h-full bg-[#0a0f14]"
                                    style={{ zIndex: 0 }}
                                >
                                    <TileLayer
                                        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                    />
                                    
                                    {isActive && orderState !== 'idle' && orderState !== 'new_task' && (
                                        <>
                                            <Marker position={[13.085, 80.210]} icon={pickupIcon} />
                                            
                                            {(orderState === 'picked_up' || orderState === 'verifying_dropoff') && (
                                                <Marker position={[13.090, 80.220]} icon={dropoffIcon} />
                                            )}

                                            <Polyline 
                                                positions={[
                                                    [13.085, 80.210],
                                                    [13.087, 80.213],
                                                    [13.089, 80.218],
                                                    [13.090, 80.220]
                                                ]}
                                                color="#00D2FF"
                                                weight={3}
                                                dashArray="6, 6"
                                            />
                                        </>
                                    )}
                                </MapContainer>

                                {!isActive && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-[400] w-full h-full pointer-events-none">
                                        <p className="text-[#94A3B8] font-mono text-xs uppercase tracking-widest text-center">System Offline</p>
                                    </div>
                                )}
                            </div>

                            {/* Delivery Info Panel */}
                            <div className="flex-1 bg-[#111] p-4 flex flex-col justify-between">
                                {isActive && orderState !== 'idle' && orderState !== 'new_task' ? (
                                    <>
                                        <div className="flex justify-between items-center mb-4">
                                            <span className="text-xs font-bold bg-white/5 px-3 py-1 rounded-full text-white">Quality Store</span>
                                            <span className="text-xs font-bold text-[#94A3B8]">A Sharma</span>
                                        </div>
                                        
                                        <div className="space-y-4">
                                            <div className="flex gap-3 items-start">
                                                <div className="w-6 h-6 rounded-full bg-[#8B5CF6]/20 flex items-center justify-center border border-[#8B5CF6]/50 shrink-0">
                                                    <span className="text-[10px]">🏪</span>
                                                </div>
                                                <div>
                                                    <p className="text-[8px] font-black tracking-widest text-[#94A3B8] uppercase">Pickup Location</p>
                                                    <p className="text-xs font-bold text-white">Store: 124, Chennai</p>
                                                </div>
                                            </div>
                                            
                                            <div className="flex gap-3 items-start opacity-50">
                                                <div className="w-6 h-6 rounded-full bg-[#00D2FF]/20 flex items-center justify-center border border-[#00D2FF]/50 shrink-0">
                                                    <span className="text-[10px]">🏠</span>
                                                </div>
                                                <div>
                                                    <p className="text-[8px] font-black tracking-widest text-[#94A3B8] uppercase">Drop Location</p>
                                                    <p className="text-xs font-bold text-white">Anna Nagar, Sector 4</p>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => {
                                                if (orderState === 'assigned') setOrderState('verifying_pickup');
                                                else if (orderState === 'picked_up') setOrderState('verifying_dropoff');
                                            }}
                                            className="w-full mt-4 py-3 rounded-xl font-bold text-xs tracking-wider text-white bg-gradient-to-r from-[#FF007A] to-[#8B5CF6] hover:shadow-[0_0_20px_rgba(139,92,246,0.4)] transition-all uppercase"
                                        >
                                            {orderState === 'assigned' ? 'Verify Pickup' : 'Complete Delivery'}
                                        </button>
                                    </>
                                ) : (
                                    <div className="h-full flex items-center justify-center flex-col text-[#64748B]">
                                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-2 opacity-50"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                                        <p className="text-xs font-bold tracking-widest uppercase">No Active Delivery</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Column 2: Available Orders */}
                    <div className="flex flex-col gap-4">
                        <div className="flex justify-between items-center mb-2">
                            <div className="flex items-center gap-2">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FF007A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
                                <h2 className="text-[11px] font-black text-[#94A3B8] uppercase tracking-[0.2em]">Available Orders</h2>
                            </div>
                            <span className="text-[9px] font-black bg-[#00D2FF]/20 text-[#00D2FF] px-2 py-0.5 rounded tracking-widest uppercase">Orders Nearby: 2</span>
                        </div>

                        <div className="flex flex-col gap-4 h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                            {!isActive ? (
                                <div className="bg-[#111] border border-white/5 rounded-3xl p-6 h-full flex items-center justify-center">
                                    <p className="text-[#64748B] text-xs font-bold tracking-widest uppercase text-center">Go online<br/>to see orders</p>
                                </div>
                            ) : (
                                <>
                                    {/* Order Card 1 */}
                                    <div className={`bg-[#111] border border-white/5 rounded-3xl p-5 ${orderState === 'new_task' ? 'animate-pulse border-[#00D2FF]/50 shadow-[0_0_20px_rgba(0,210,255,0.1)]' : ''}`}>
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex items-center gap-2">
                                                <span className="bg-white/10 p-1.5 rounded-lg text-xs">🏪</span>
                                                <span className="font-bold text-sm text-white">Store 121</span>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-[8px] font-black text-[#94A3B8] uppercase tracking-widest">Payout Amount</p>
                                                <p className="font-black text-lg text-[#00D2FF]">₹7.50</p>
                                            </div>
                                        </div>

                                        <div className="flex gap-2 mb-5">
                                            <div className="flex-1 bg-black/40 rounded-xl p-2 border border-white/5">
                                                <p className="text-[8px] font-black text-[#64748B] uppercase tracking-widest mb-1">Estimated Distance</p>
                                                <p className="font-bold text-xs text-white">2.1 km</p>
                                            </div>
                                            <div className="flex-1 bg-black/40 rounded-xl p-2 border border-white/5">
                                                <p className="text-[8px] font-black text-[#64748B] uppercase tracking-widest mb-1">Estimated Time</p>
                                                <p className="font-bold text-xs text-white">12 mins</p>
                                            </div>
                                        </div>

                                        <button 
                                            onClick={() => {
                                                const newState = 'assigned' as const;
                                                if (incomingOrder?.id) setCurrentOrderId(incomingOrder.id);
                                                setOrderState(newState);
                                            }}
                                            disabled={orderState !== 'idle' && orderState !== 'new_task'}
                                            className="w-full py-3 rounded-xl font-black text-[10px] tracking-[0.2em] uppercase text-white bg-gradient-to-r from-[#4F46E5] via-[#a855f7] to-[#FF007A] hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Accept Order
                                        </button>
                                    </div>

                                    {/* Order Card 2 */}
                                    <div className="bg-[#111] border border-white/5 rounded-3xl p-5 opacity-70 hover:opacity-100 transition-opacity">
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex items-center gap-2">
                                                <span className="bg-white/10 p-1.5 rounded-lg text-xs">🏪</span>
                                                <span className="font-bold text-sm text-white">Store 122</span>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-[8px] font-black text-[#94A3B8] uppercase tracking-widest">Payout Amount</p>
                                                <p className="font-black text-lg text-[#00D2FF]">₹7.50</p>
                                            </div>
                                        </div>

                                        <div className="flex gap-2 mb-5">
                                            <div className="flex-1 bg-black/40 rounded-xl p-2 border border-white/5">
                                                <p className="text-[8px] font-black text-[#64748B] uppercase tracking-widest mb-1">Estimated Distance</p>
                                                <p className="font-bold text-xs text-white">2.1 km</p>
                                            </div>
                                            <div className="flex-1 bg-black/40 rounded-xl p-2 border border-white/5">
                                                <p className="text-[8px] font-black text-[#64748B] uppercase tracking-widest mb-1">Estimated Time</p>
                                                <p className="font-bold text-xs text-white">12 mins</p>
                                            </div>
                                        </div>

                                        <button 
                                            disabled={orderState !== 'idle' && orderState !== 'new_task'}
                                            className="w-full py-3 rounded-xl font-black text-[10px] tracking-[0.2em] uppercase text-white bg-gradient-to-r from-[#4F46E5] via-[#a855f7] to-[#FF007A] hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Accept Order
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Column 3: Delivery Performance */}
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-2 mb-2">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FF007A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
                            <h2 className="text-[11px] font-black text-[#94A3B8] uppercase tracking-[0.2em]">Delivery Performance</h2>
                        </div>

                        <div className="bg-[#111] border border-white/5 rounded-3xl p-6 h-[400px] flex flex-col justify-between relative overflow-hidden">
                            {/* Avg Time */}
                            <div className="flex justify-between items-center bg-black/40 rounded-2xl p-4 border border-white/5">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-[#00D2FF]/10 flex items-center justify-center text-[#00D2FF]">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                                    </div>
                                    <div>
                                        <p className="text-[9px] font-black text-[#94A3B8] uppercase tracking-widest mb-0.5">Avg. Delivery Time <span className="text-[#64748B] ml-2 font-mono">16m data</span></p>
                                        <p className="font-black text-2xl text-white tracking-tight">14 MIN</p>
                                    </div>
                                </div>
                                {/* Mini Bar Chart */}
                                <div className="flex items-end gap-1 h-8">
                                    <div className="w-1.5 h-full bg-[#333] rounded-t-sm"></div>
                                    <div className="w-1.5 h-3/4 bg-[#333] rounded-t-sm"></div>
                                    <div className="w-1.5 h-1/2 bg-[#00D2FF] rounded-t-sm"></div>
                                    <div className="w-1.5 h-full bg-[#333] rounded-t-sm"></div>
                                    <div className="w-1.5 h-1/4 bg-[#333] rounded-t-sm"></div>
                                </div>
                            </div>

                            {/* Divider */}
                            <div className="w-full h-px bg-white/5 my-2"></div>

                            {/* Ratings */}
                            <div>
                                <div className="flex justify-between items-end mb-4">
                                    <p className="text-[9px] font-black text-[#94A3B8] uppercase tracking-widest">Rider Rating</p>
                                    <p className="text-[8px] font-black text-[#64748B] uppercase tracking-widest">Avg 4.9</p>
                                </div>
                                <div className="flex justify-between items-center">
                                    <div className="flex gap-1">
                                        {[1, 2, 3, 4, 5].map(star => (
                                            <svg key={star} width="16" height="16" viewBox="0 0 24 24" fill="#00D2FF" stroke="#00D2FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                                        ))}
                                    </div>
                                    <p className="font-black text-3xl text-white">4.9</p>
                                </div>
                                {/* rating segments */}
                                <div className="flex gap-1 mt-4">
                                    <div className="h-1 flex-1 bg-[#00D2FF] rounded-full"></div>
                                    <div className="h-1 flex-1 bg-[#00D2FF] rounded-full"></div>
                                    <div className="h-1 flex-1 bg-[#00D2FF] rounded-full"></div>
                                    <div className="h-1 flex-1 bg-[#00D2FF] rounded-full"></div>
                                    <div className="h-1 flex-1 bg-[#333] rounded-full"></div>
                                </div>
                            </div>

                            {/* Divider */}
                            <div className="w-full h-px bg-white/5 my-2"></div>

                            {/* Bonus Progress */}
                            <div>
                                <div className="flex justify-between items-end mb-4">
                                    <p className="text-[9px] font-black text-[#94A3B8] uppercase tracking-widest">Bonus Progress</p>
                                    <p className="text-[9px] font-black text-white">70%</p>
                                </div>
                                <div className="w-full h-2 bg-[#222] rounded-full overflow-hidden mb-2">
                                    <div className="h-full bg-gradient-to-r from-[#4F46E5] to-[#FF007A] w-[70%]"></div>
                                </div>
                                <p className="text-[8px] font-black text-[#64748B] uppercase tracking-widest">Next bonus at 30 orders</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Secure Verify Module (Image Capture Modal) */}
                {(orderState === 'verifying_pickup' || orderState === 'verifying_dropoff') && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                        <div className="backdrop-blur-[24px] bg-[#050505]/80 border border-white/20 rounded-[2rem] p-8 w-full max-w-sm relative flex flex-col items-center shadow-[0_0_50px_rgba(255,0,122,0.2)]">
                            <button 
                                onClick={() => {
                                    setCapturedImage(null);
                                    setOrderState(orderState === 'verifying_pickup' ? 'assigned' : 'picked_up');
                                }} 
                                className="absolute top-6 right-6 text-[#94A3B8] hover:text-white"
                            >
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                            </button>

                            <h3 className="text-xl font-bold mb-6 text-center text-white flex items-center gap-2">
                                <span className="text-[#8B5CF6]">📷</span> 
                                {orderState === 'verifying_pickup' ? 'Verify Pickup' : 'Verify Drop-off'}
                            </h3>

                            {/* Camera Box / Preview */}
                            <div className="w-full aspect-square bg-[#0a0a0a] rounded-2xl relative overflow-hidden flex items-center justify-center mb-6 border-2 border-[#FF007A] shadow-[0_0_30px_rgba(255,0,122,0.15)]">
                                {capturedImage ? (
                                    <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
                                ) : (
                                    <>
                                        {/* Live video feed */}
                                        <video
                                            ref={videoRef}
                                            autoPlay
                                            playsInline
                                            muted
                                            className="absolute inset-0 w-full h-full object-cover"
                                        />
                                        {/* Hidden canvas used for screenshot */}
                                        <canvas ref={canvasRef} className="hidden" />

                                        {/* Camera error */}
                                        {cameraError && (
                                            <div className="absolute inset-0 flex flex-col items-center justify-center text-red-400 z-20 px-4 text-center bg-black/80">
                                                <span className="text-3xl mb-2">📵</span>
                                                <p className="text-xs font-bold">{cameraError}</p>
                                                <button onClick={startCamera} className="mt-3 text-xs underline text-white">Retry</button>
                                            </div>
                                        )}

                                        {/* Corner markers */}
                                        <div className="absolute top-4 left-4 w-6 h-6 border-t-4 border-l-4 border-white opacity-80 z-20 pointer-events-none" />
                                        <div className="absolute top-4 right-4 w-6 h-6 border-t-4 border-r-4 border-white opacity-80 z-20 pointer-events-none" />
                                        <div className="absolute bottom-4 left-4 w-6 h-6 border-b-4 border-l-4 border-white opacity-80 z-20 pointer-events-none" />
                                        <div className="absolute bottom-4 right-4 w-6 h-6 border-b-4 border-r-4 border-white opacity-80 z-20 pointer-events-none" />

                                        {/* Shutter button */}
                                        <button
                                            onClick={capture}
                                            className="absolute bottom-6 w-14 h-14 bg-white/20 backdrop-blur-md border-2 border-white rounded-full flex items-center justify-center cursor-pointer hover:bg-white/40 transition-colors z-30 shadow-[0_0_20px_rgba(255,0,122,0.5)] active:scale-95"
                                        >
                                            <div className="w-10 h-10 bg-white rounded-full" />
                                        </button>
                                        <span className="absolute bottom-2 text-[10px] font-bold tracking-widest text-white uppercase drop-shadow-md z-20 pointer-events-none">Tap to Capture</span>
                                    </>
                                )}

                                {/* Upload overlay */}
                                {isUploading && (
                                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-20">
                                        <div className="w-8 h-8 rounded-full border-2 border-t-[#00D2FF] border-r-[#00D2FF] border-b-transparent border-l-transparent animate-spin mb-3" />
                                        <span className="text-xs font-bold tracking-widest uppercase text-[#00D2FF]">Verifying...</span>
                                    </div>
                                )}
                            </div>

                            <button 
                                onClick={handleVerifySubmit}
                                disabled={!capturedImage || isUploading}
                                className="w-full py-4 rounded-xl font-black text-xs tracking-widest uppercase text-white bg-gradient-to-r from-[#4F46E5] to-[#FF007A] hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(255,0,122,0.3)]"
                            >
                                {isUploading ? 'Processing...' : 'Submit Verification'}
                            </button>
                        </div>
                    </div>
                )}

                {/* Delivery Complete Toast */}
                {orderState === 'delivered' && (
                    <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-40 animate-bounce">
                        <div className="backdrop-blur-xl bg-[#8B5CF6]/20 border border-[#8B5CF6] px-8 py-4 rounded-full shadow-[0_0_30px_rgba(139,92,246,0.4)] flex items-center gap-3">
                            <span className="text-2xl">🎉</span>
                            <div>
                                <p className="font-bold text-white text-lg leading-tight">Delivery Successful!</p>
                                <p className="text-xs text-[#94A3B8]">Ready for next dispatch.</p>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
