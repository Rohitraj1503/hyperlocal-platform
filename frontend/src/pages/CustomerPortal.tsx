import { useState, useEffect, useRef, useMemo } from 'react';
import Logo from '../components/Logo';
import { useNavigate } from 'react-router-dom';
import ProfileDropdown from '../components/ProfileDropdown';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { createClient } from '@supabase/supabase-js';


const supabase = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_ANON_KEY
);

// ── Emoji mappings ──────────────────────────────────────────────────
const CATEGORY_EMOJI: Record<string, string> = {
    'Fresh Produce': '🥦', 'Daily Dairy': '🥛', 'Snack & Sips': '🍿',
    'Beverages': '🧃', 'Meat & Seafood': '🍗', 'Bakery': '🥐',
    'Quick Meals': '🍝', 'Grains & Pulses': '🌾', 'Frozen Foods': '🧊',
    'Personal Care': '🧴', 'Cleaning': '🧹', 'Baby Care': '🍼',
};
const TYPE_EMOJI: Record<string, string> = {
    'Vegetable': '🥦', 'Fruit': '🍎', 'Herbs': '🌿',
    'Milk/Curd': '🥛', 'Cheese/Butter': '🧀', 'Eggs': '🥚',
    'Chips/Crisps': '🍟', 'Biscuits': '🍪', 'Namkeen': '🥨',
    'Cold Drinks': '🥤', 'Juices': '🧃', 'Tea/Coffee': '☕',
    'Chicken': '🍗', 'Mutton': '🍖', 'Fish/Seafood': '🐟',
    'Breads': '🍞', 'Cakes/Muffins': '🧁', 'Buns/Pav': '🫓',
    'Rice': '🍚', 'Lentils': '🫘', 'Pasta': '🍝',
};
const getEmoji = (category?: string, type?: string) =>
    (type && TYPE_EMOJI[type]) || (category && CATEGORY_EMOJI[category]) || '🛒';

// ── Leaflet icons ───────────────────────────────────────────────────
const liveLocationIcon = new L.DivIcon({
    className: 'bg-transparent border-none',
    html: `<div class="relative flex items-center justify-center pointer-events-none">
        <div class="absolute w-14 h-14 rounded-full animate-ping" style="background:rgba(79,172,254,0.25)"></div>
        <div class="relative z-10 w-9 h-9 bg-white rounded-full flex items-center justify-center" style="box-shadow:0 0 20px rgba(79,172,254,0.8)">
            <div class="w-4 h-4 rounded-full" style="background:#4facfe"></div>
        </div></div>`,
    iconSize: [36, 36], iconAnchor: [18, 18]
});

const deliveryIcon = new L.DivIcon({
    className: 'bg-transparent border-none',
    html: `<div class="relative flex items-center justify-center pointer-events-none">
        <div class="absolute w-12 h-12 rounded-full animate-ping" style="background:rgba(255,0,122,0.25)"></div>
        <div class="relative z-10 w-8 h-8 bg-white rounded-full flex items-center justify-center" style="box-shadow:0 0 15px rgba(255,0,122,0.7)">
            <div class="w-3 h-3 rounded-full" style="background:#FF007A"></div>
        </div></div>`,
    iconSize: [32, 32], iconAnchor: [16, 16]
});

function MapController({ center }: { center: [number, number] | null }) {
    const map = useMap();
    const prev = useRef<string>('');
    useEffect(() => {
        if (!center) return;
        const key = center.join(',');
        if (key !== prev.current) { prev.current = key; map.flyTo(center, 15, { duration: 1.2 }); }
    }, [center, map]);
    return null;
}

// ── Component ───────────────────────────────────────────────────────
export default function CustomerPortal() {
    const navigate = useNavigate();
    const [quantities, setQuantities] = useState<Record<string, number>>({});
    const [isCartOpen, setIsCartOpen] = useState(false);

    // Live inventory
    const [products, setProducts] = useState<any[]>([]);
    const [loadingProducts, setLoadingProducts] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');

    useEffect(() => {
        const fetchItems = async () => {
            setLoadingProducts(true);
            try {
                let query = supabase.from('inventory').select('*');

                const { data, error } = await query;
                if (error) throw error;
                setProducts(data || []);
            } catch (error) {
                console.error('Error fetching products:', error);
            } finally {
                setLoadingProducts(false);
            }
        };
        fetchItems();
        const ch = supabase.channel('cp-inventory')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, (payload) => {
                if (payload.eventType === 'INSERT') {
                    setProducts(prev => {
                        return [...prev, payload.new];
                    });
                } else if (payload.eventType === 'UPDATE') {
                    setProducts(prev => prev.map(p => (p.id === payload.new.id ? payload.new : p)));
                } else if (payload.eventType === 'DELETE') {
                    setProducts(prev => prev.filter(p => p.id !== payload.old.id));
                }
            })
            .subscribe();
        return () => { supabase.removeChannel(ch); };
    }, []);


    const categories = useMemo(() =>
        ['All', ...Array.from(new Set(products.map(p => p.category).filter(Boolean)))],
        [products]);

    const filteredProducts = useMemo(() => products.filter(p => {
        const okCat = activeCategory === 'All' || p.category === activeCategory;
        const q = searchQuery.trim().toLowerCase();
        const okSearch = !q || [p.name, p.category, p.type, p.store_name].some(v => {
            if (typeof v === 'string') return v.toLowerCase().includes(q);
            return false;
        });
        return okCat && okSearch;
    }), [products, activeCategory, searchQuery]);

    // Map state
    const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
    const [livePosition, setLivePosition] = useState<[number, number] | null>(null);
    const [deliveryPosition, setDeliveryPosition] = useState<[number, number] | null>(null);
    const [mapCenter, setMapCenter] = useState<[number, number]>([20.5937, 78.9629]);
    const [deliveryAddress, setDeliveryAddress] = useState('Detecting location...');
    const [recipientAddress, setRecipientAddress] = useState('');
    const [locationStatus, setLocationStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [geocodeStatus, setGeocodeStatus] = useState<'idle' | 'loading' | 'found' | 'error'>('idle');

    const openLocationModal = () => {
        setIsLocationModalOpen(true);
        setLocationStatus('loading');
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const { latitude: lat, longitude: lng } = pos.coords;
                setLivePosition([lat, lng]);
                setMapCenter([lat, lng]);
                setLocationStatus('success');
                try {
                    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`);
                    const data = await res.json();
                    if (data?.address) {
                        const a = data.address;
                        const pincode = a.postcode || '';
                        const city = a.city || a.town || a.suburb || a.state_district || '';
                        setDeliveryAddress(pincode ? `${pincode}${city ? ', ' + city : ''}` : (a.road ? `${a.road}, ${city}` : data.display_name.split(',').slice(0, 2).join(',')).replace(/,\s*$/, ''));
                    } else {
                        setDeliveryAddress('Location verified.');
                    }
                } catch { setDeliveryAddress('Location verified.'); }
            },
            () => { setLocationStatus('error'); setDeliveryAddress('Location required'); },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    // Auto-detect on load
    useEffect(() => {
        openLocationModal();
    }, []);

    const geocodeRecipientAddress = async (address: string) => {
        if (!address.trim()) { setDeliveryPosition(null); setGeocodeStatus('idle'); return; }
        setGeocodeStatus('loading');
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`);
            const data = await res.json();
            if (data?.length > 0) {
                const pos: [number, number] = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
                setDeliveryPosition(pos); setMapCenter(pos); setGeocodeStatus('found');
            } else { setGeocodeStatus('error'); }
        } catch { setGeocodeStatus('error'); }
    };

    const MapClickHandler = () => {
        useMapEvents({
            click(e) { setDeliveryPosition([e.latlng.lat, e.latlng.lng]); setRecipientAddress(''); setGeocodeStatus('idle'); },
        });
        return null;
    };

    const updateQuantity = (id: string, delta: number) => {
        setQuantities(prev => ({ ...prev, [id]: Math.max(0, (prev[id] || 0) + delta) }));
    };

    const hasItems = Object.values(quantities).some(q => q > 0);

    const cartTotal = useMemo(() =>
        Object.entries(quantities).reduce((acc, [id, q]) => acc + q * (products.find((p: any) => String(p.id) === id)?.price || 0), 0),
        [quantities, products]);

    const handlePlaceOrder = () => {
        const items = Object.entries(quantities).filter(([_, qty]) => qty > 0).map(([id, qty]) => {
            const p = products.find((p: any) => String(p.id) === id);
            return { id: p?.id, name: p?.name, price: p?.price || 0, icon: getEmoji(p?.category, p?.type), category: p?.category, quantity: qty };
        });
        if (!items.length) return;
        navigate('/order-confirmation', {
            state: { items, totalAmount: cartTotal, deliveryAddress, deliveryPosition: deliveryPosition || livePosition }
        });
    };

    return (
        <div className="min-h-screen bg-[#0b0212] text-white font-sans overflow-hidden relative">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#ff0844]/10 blur-[120px] rounded-full pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#4facfe]/10 blur-[120px] rounded-full pointer-events-none" />

            {/* Header */}
            <header className="px-4 md:px-8 py-6 flex flex-col md:flex-row items-center justify-between relative z-50 w-full max-w-7xl mx-auto gap-4">
                <div className="flex items-center gap-8 w-full md:w-auto justify-between md:justify-start">
                    <Logo size="sm" />
                </div>
                <div className="flex-1 w-full max-w-md mx-4">
                    <div className="relative w-full rounded-full p-[1px] bg-gradient-to-r from-[#ff0844] to-[#4facfe]">
                        <div className="bg-[#0b0212] rounded-full flex items-center px-4 py-2 w-full h-full">
                            <span className="text-[#E2E8F0]/50 mr-2">🔍</span>
                            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                                placeholder="Search groceries, snacks, dairy..."
                                className="bg-transparent border-none outline-none text-white w-full text-sm placeholder:text-[#E2E8F0]/50" />
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-4 text-sm w-full md:w-auto justify-between md:justify-end">
                    <button onClick={openLocationModal}
                        className="hidden lg:flex items-center gap-2 cursor-pointer bg-white/5 px-4 py-2 rounded-full hover:bg-white/10 transition-colors border border-white/5 active:scale-95">
                        <span className="text-[#E2E8F0]/80">Deliver to: <span className="text-white font-medium italic underline decoration-[#ff0844]/50 underline-offset-4">{deliveryAddress}</span></span>
                        <span className="text-[10px] ml-1 opacity-50">▼</span>
                    </button>
                    <div className="flex gap-4 items-center">
                        <button onClick={() => setIsCartOpen(true)}
                            className="relative px-3 py-2 rounded-full hover:bg-white/10 transition-colors flex items-center gap-2 border border-white/10">
                            <span>🛒</span> <span className="font-bold text-[#ff0844]">{Object.values(quantities).reduce((a, b) => a + b, 0)}</span>
                        </button>
                        <ProfileDropdown role="CUSTOMER" />
                    </div>
                </div>
            </header>

            {/* Main */}
            <main className="pt-8 pb-32 px-4 md:px-8 relative z-10 w-full max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-4xl md:text-6xl font-black italic tracking-tighter mb-2 underline decoration-[#ff0844] decoration-4 underline-offset-8">
                        FASTER IS BETTER.
                    </h1>
                    <p className="text-white/40 font-mono text-xs uppercase tracking-[0.4em] mt-4">Live Store Inventory // Delivered in 10m</p>
                </div>

                {/* Category filter tabs */}
                <div className="flex gap-2 flex-wrap mb-8">
                    {categories.map(cat => (
                        <button key={cat} onClick={() => setActiveCategory(cat)}
                            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border ${activeCategory === cat
                                ? 'bg-gradient-to-r from-[#ff0844] to-[#4facfe] text-white border-transparent shadow-[0_0_10px_rgba(255,8,68,0.4)]'
                                : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10'}`}>
                            {cat === 'All' ? '⚡ All' : cat}
                        </button>
                    ))}
                </div>

                {/* Product Grid */}
                {loadingProducts ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="bg-white/[0.03] border border-white/10 rounded-[2rem] p-6 animate-pulse">
                                <div className="w-full aspect-square bg-white/5 rounded-3xl mb-6" />
                                <div className="h-3 bg-white/10 rounded mb-2 w-1/2" />
                                <div className="h-5 bg-white/10 rounded mb-4 w-3/4" />
                                <div className="h-8 bg-white/10 rounded-full" />
                            </div>
                        ))}
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 text-white/30">
                        <span className="text-6xl mb-4">🛒</span>
                        <p className="font-bold tracking-widest text-sm uppercase">
                            {products.length === 0 ? 'No items in stock yet' : 'No items match your search'}
                        </p>
                        <p className="text-xs mt-2 opacity-60">
                            {products.length === 0 ? 'Merchants are adding products — check back soon!' : 'Try a different category or keyword'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {filteredProducts.map((prod: any) => {
                            const pid = String(prod.id);
                            const qty = quantities[pid] || 0;
                            return (
                                <div key={pid} className="bg-white/[0.03] backdrop-blur-md border border-white/10 rounded-[2rem] p-6 group transition-all duration-500 hover:shadow-[0_0_30px_rgba(255,8,68,0.1)] hover:border-[#ff0844]/30 flex flex-col relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#ff0844]/10 to-transparent blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <div className="w-full aspect-square bg-white/5 rounded-3xl flex items-center justify-center text-6xl mb-6 shadow-inner relative z-10 group-hover:scale-110 transition-transform duration-500">
                                        {getEmoji(prod.category, prod.type)}
                                    </div>
                                    <div className="flex flex-col flex-1 relative z-10">
                                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                                            <p className="text-[10px] text-[#ff0844] font-bold uppercase tracking-widest">{prod.category}</p>
                                            {prod.type && <span className="text-[9px] bg-white/10 px-2 py-0.5 rounded-full text-white/50">{prod.type}</span>}
                                        </div>
                                        <h3 className="text-lg font-black tracking-tight leading-tight mb-1">{prod.name}</h3>
                                        <div className="flex items-center gap-2 mb-4 flex-wrap">
                                            <span className="text-white/40 text-xs flex items-center gap-1">
                                                🏪 {prod.store_name || prod.merchant_id || 'Unknown Store'}
                                            </span>
                                            <span className="text-[9px] text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full">{prod.quantity} in stock</span>
                                        </div>
                                        <div className="mt-auto flex justify-between items-center">
                                            <span className="text-2xl font-black text-white">₹{prod.price}</span>
                                            <div className="relative h-8 w-24">
                                                {qty === 0 ? (
                                                    <button onClick={() => updateQuantity(pid, 1)}
                                                        className="absolute inset-0 bg-gradient-to-r from-[#FF007A] to-[#8B5CF6] text-white font-bold text-[10px] uppercase tracking-widest rounded-full shadow-lg shadow-[#FF007A]/20 active:scale-95 transition-all">
                                                        BUY
                                                    </button>
                                                ) : (
                                                    <div className="absolute inset-0 flex items-center justify-between bg-white text-black rounded-full px-1 shadow-lg animate-in zoom-in-75 duration-200">
                                                        <button onClick={() => updateQuantity(pid, -1)} className="w-6 h-6 flex items-center justify-center font-bold hover:bg-black/5 rounded-full transition-colors">-</button>
                                                        <span className="font-black text-xs">{qty}</span>
                                                        <button onClick={() => updateQuantity(pid, 1)} className="w-6 h-6 flex items-center justify-center font-bold hover:bg-black/5 rounded-full transition-colors">+</button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Promo banners */}
                <div className="mt-20 grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-gradient-to-br from-[#FF007A]/20 to-transparent p-10 rounded-[3rem] border border-[#FF007A]/10 flex flex-col justify-center">
                        <div className="text-4xl font-black italic mb-4 leading-none">NO SUBSCRIPTION.<br />JUST LOGISTICS.</div>
                        <p className="text-white/40 font-mono text-[10px] uppercase tracking-widest">Live Store Inventory // 24/7 Dispatch</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/5 rounded-3xl p-6 border border-white/5 flex flex-col justify-end"><span className="text-3xl mb-4">🚀</span><p className="font-bold text-xs">Lightning Delivery</p></div>
                        <div className="bg-white/5 rounded-3xl p-6 border border-white/5 flex flex-col justify-end"><span className="text-3xl mb-4">🔒</span><p className="font-bold text-xs">Secure Verify</p></div>
                    </div>
                </div>
            </main>

            {/* FAB */}
            {hasItems && (
                <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-bottom-10 duration-500">
                    <button onClick={handlePlaceOrder}
                        className="group relative overflow-hidden px-10 py-5 rounded-full bg-gradient-to-r from-[#FF007A] to-[#8B5CF6] text-white font-black italic text-sm tracking-widest shadow-[0_20px_40px_rgba(255,0,122,0.6)] hover:scale-105 active:scale-95 transition-all flex items-center gap-3">
                        PLACE ORDER
                        <span className="opacity-50 text-[10px] bg-white/20 px-2 py-0.5 rounded-full">₹{cartTotal}</span>
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                    </button>
                </div>
            )}

            {/* Cart Sidebar */}
            {isCartOpen && (
                <div className="fixed inset-0 z-[200] flex justify-end">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm cursor-pointer" onClick={() => setIsCartOpen(false)} />
                    <div className="relative w-full max-w-md bg-[#0b0212]/95 backdrop-blur-3xl border-l border-white/5 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                            <h2 className="text-xl font-black tracking-tight flex items-center gap-2 text-white">🛒 Your Cart</h2>
                            <button onClick={() => setIsCartOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white">✕</button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                            {!hasItems ? (
                                <div className="h-full flex flex-col items-center justify-center text-white/50 space-y-4">
                                    <span className="text-6xl opacity-50">🛍️</span>
                                    <p className="font-bold tracking-widest text-xs uppercase opacity-70">Your cart is empty</p>
                                </div>
                            ) : (
                                Object.entries(quantities).filter(([_, qty]) => qty > 0).map(([id, qty]) => {
                                    const prod = products.find((p: any) => String(p.id) === id);
                                    if (!prod) return null;
                                    return (
                                        <div key={id} className="flex gap-4 p-4 rounded-3xl bg-white/5 border border-white/5 items-center hover:bg-white/10 transition-colors">
                                            <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-3xl shrink-0 shadow-inner">{getEmoji(prod.category, prod.type)}</div>
                                            <div className="flex-1">
                                                <h4 className="font-bold text-sm mb-1 text-white truncate max-w-[140px]">{prod.name}</h4>
                                                <p className="text-[#ff0844] font-black">₹{prod.price}</p>
                                            </div>
                                            <div className="flex items-center bg-[#0b0212] rounded-full p-1 border border-white/10 shadow-inner">
                                                <button onClick={() => updateQuantity(id, -1)} className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center font-bold text-white transition-colors">-</button>
                                                <span className="font-black text-xs w-6 text-center text-white">{qty}</span>
                                                <button onClick={() => updateQuantity(id, 1)} className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center font-bold text-[#ff0844] transition-colors">+</button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                        {hasItems && (
                            <div className="p-6 border-t border-white/5 bg-black/40">
                                <div className="flex justify-between items-center mb-6 px-2">
                                    <span className="text-xs font-bold tracking-widest uppercase text-white/60">Total Amount</span>
                                    <span className="text-3xl font-black text-white">₹{cartTotal}</span>
                                </div>
                                <button onClick={() => { setIsCartOpen(false); handlePlaceOrder(); }}
                                    className="w-full py-5 rounded-2xl font-black text-[10px] tracking-[0.2em] uppercase text-white bg-gradient-to-r from-[#FF007A] to-[#8B5CF6] hover:opacity-90 transition-all shadow-[0_0_30px_rgba(255,0,122,0.4)]">
                                    Checkout & Dispatch
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Location Map Modal */}
            {isLocationModalOpen && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-md cursor-pointer" onClick={() => setIsLocationModalOpen(false)} />
                    <div className="relative w-full max-w-2xl bg-[#0b0212] border border-white/10 rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                            <div>
                                <h2 className="text-xl font-black tracking-tight text-white mb-1">Set Delivery Location</h2>
                                <p className="text-[#94A3B8] text-xs font-mono uppercase tracking-widest">
                                    {locationStatus === 'loading' && '📡 Fetching your live location...'}
                                    {locationStatus === 'success' && '📍 Live location found — blue dot is you'}
                                    {locationStatus === 'error' && '⚠️ Location access denied — tap map to pin'}
                                    {locationStatus === 'idle' && 'Tap the map to drop a delivery pin'}
                                </p>
                            </div>
                            <button onClick={() => setIsLocationModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white">✕</button>
                        </div>

                        <div className="h-[360px] w-full bg-[#1a1a1a] relative z-0">
                            <MapContainer center={mapCenter} zoom={13} scrollWheelZoom className="w-full h-full" zoomControl>
                                <TileLayer
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                />
                                <MapController center={mapCenter} />
                                <MapClickHandler />
                                {livePosition && (
                                    <Marker position={livePosition} icon={liveLocationIcon}>
                                        <Popup>📍 You are here</Popup>
                                    </Marker>
                                )}
                                {deliveryPosition && (
                                    <Marker position={deliveryPosition} icon={deliveryIcon}>
                                        <Popup>🏠 Delivery to this address</Popup>
                                    </Marker>
                                )}
                            </MapContainer>
                            <div className="absolute inset-0 ring-1 ring-inset ring-white/10 pointer-events-none z-[400]" />
                            <div className="absolute top-3 left-3 z-[500] bg-black/70 backdrop-blur-md rounded-xl px-3 py-2 text-xs flex flex-col gap-1.5 border border-white/10">
                                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ background: '#4facfe', boxShadow: '0 0 6px rgba(79,172,254,0.8)' }} /> Your live location</div>
                                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ background: '#FF007A', boxShadow: '0 0 6px rgba(255,0,122,0.8)' }} /> Delivery address</div>
                            </div>
                        </div>

                        <div className="p-6 border-t border-white/5 bg-black/40 flex flex-col gap-4">
                            <div>
                                <label className="block text-xs font-bold tracking-widest uppercase mb-1" style={{ color: '#4facfe' }}>Your Current Location</label>
                                <div className="w-full bg-white/5 border border-[#4facfe]/20 rounded-xl px-4 py-3 text-white text-sm min-h-[46px] flex items-center">
                                    {locationStatus === 'loading' ? <span className="animate-pulse opacity-50">Detecting GPS position...</span> : deliveryAddress}
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold tracking-widest uppercase mb-1" style={{ color: '#FF007A' }}>
                                    Recipient Address <span className="text-white/30 normal-case font-normal">(optional — ordering for someone else?)</span>
                                </label>
                                <div className="relative">
                                    <input type="text" value={recipientAddress}
                                        onChange={(e) => setRecipientAddress(e.target.value)}
                                        onBlur={() => geocodeRecipientAddress(recipientAddress)}
                                        onKeyDown={(e) => e.key === 'Enter' && geocodeRecipientAddress(recipientAddress)}
                                        placeholder="e.g. 12 MG Road, Bangalore, Karnataka"
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-[#FF007A]/50 transition-colors placeholder:text-white/20 pr-20"
                                    />
                                    <button onClick={() => geocodeRecipientAddress(recipientAddress)}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-xs px-3 py-1.5 rounded-lg transition-colors border border-[#FF007A]/30"
                                        style={{ background: 'rgba(255,0,122,0.2)', color: '#FF007A' }}>
                                        {geocodeStatus === 'loading' ? '...' : 'Find →'}
                                    </button>
                                </div>
                                {geocodeStatus === 'error' && <p className="text-xs text-red-400 mt-1">⚠️ Address not found. Try being more specific.</p>}
                                {geocodeStatus === 'found' && <p className="text-xs text-green-400 mt-1">✅ Location pinned on map!</p>}
                            </div>
                            <button onClick={() => setIsLocationModalOpen(false)}
                                className="w-full py-4 rounded-xl font-black text-xs tracking-[0.2em] uppercase text-white transition-all border border-white/10 mt-1"
                                style={{ background: 'linear-gradient(to right, rgba(79,172,254,0.2), rgba(255,0,122,0.2))' }}>
                                ✅ Confirm Location
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
