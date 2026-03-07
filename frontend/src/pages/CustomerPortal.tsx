import { useState } from 'react';
import Logo from '../components/Logo';
import { useNavigate } from 'react-router-dom';
import ProfileDropdown from '../components/ProfileDropdown';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Leaflet specific pin
const userLocationIcon = new L.DivIcon({
    className: 'bg-transparent border-none',
    html: `
        <div class="relative flex items-center justify-center pointer-events-none">
            <div class="absolute w-12 h-12 bg-[#FF007A]/20 rounded-full animate-ping"></div>
            <div class="relative z-10 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(255,0,122,0.6)]">
                <div class="w-3 h-3 bg-[#FF007A] rounded-full"></div>
            </div>
        </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
});

const MOCK_PRODUCTS = [
    { id: '1', name: "Organic Avocado", price: 150, icon: "🥑", category: "Fresh Produce", store: "Nature's Basket" },
    { id: '2', name: "Fresh Milk", price: 65, icon: "🥛", category: "Daily Dairy", store: "Amul Direct" },
    { id: '3', name: "Nacho Chips", price: 99, icon: "🍿", category: "Snack & Sips", store: "Snack Corner" },
    { id: '4', name: "Arrabbiata Pasta", price: 299, icon: "🍝", category: "Quick Meals", store: "Chef's Kitchen" }
];

export default function CustomerPortal() {
    const navigate = useNavigate();
    const [quantities, setQuantities] = useState<Record<string, number>>({});
    const [isCartOpen, setIsCartOpen] = useState(false);
    
    // Map / Location State
    const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
    const [deliveryPosition, setDeliveryPosition] = useState<[number, number]>([28.5355, 77.3910]); // Default: Noida
    const [deliveryAddress, setDeliveryAddress] = useState('Tech Tower, Noida');

    // Helper component to bind map clicks
    const LocationSelector = () => {
        useMapEvents({
            async click(e) {
                const { lat, lng } = e.latlng;
                setDeliveryPosition([lat, lng]);
                
                // Reverse geocode explicitly to a string
                try {
                    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
                    const data = await res.json();
                    if (data && data.display_name) {
                        // Extract a shorter version if possible
                        const shortAddress = data.address.road 
                            ? `${data.address.road}, ${data.address.city || data.address.town || data.address.suburb || ''}` 
                            : data.display_name.split(',').slice(0, 2).join(',');
                            
                        setDeliveryAddress(shortAddress.replace(/,\s*$/, "")); // Trim trailing commas
                    }
                } catch (error) {
                    console.error("Geocoding failed", error);
                }
            },
        });
        return deliveryPosition ? <Marker position={deliveryPosition} icon={userLocationIcon} /> : null;
    };

    const updateQuantity = (id: string, delta: number) => {
        setQuantities(prev => {
            const current = prev[id] || 0;
            const next = Math.max(0, current + delta);
            return { ...prev, [id]: next };
        });
    };

    const hasItems = Object.values(quantities).some(q => q > 0);

    const handlePlaceOrder = () => {
        const items = Object.entries(quantities)
            .filter(([_, qty]) => qty > 0)
            .map(([id, qty]) => {
                const product = MOCK_PRODUCTS.find(p => p.id === id);
                return {
                    id: product?.id,
                    name: product?.name,
                    price: product?.price || 0,
                    icon: product?.icon,
                    category: product?.category,
                    quantity: qty
                };
            });

        if (items.length === 0) return;

        const totalAmount = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);

        navigate('/order-confirmation', { 
            state: { 
                items, 
                totalAmount, 
                deliveryAddress,
                deliveryPosition
            }
        });
    };

    return (
        <div className="min-h-screen bg-[#0b0212] text-white font-sans overflow-hidden relative">
            {/* Ambient Background Glows */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#ff0844]/10 blur-[120px] rounded-full pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#4facfe]/10 blur-[120px] rounded-full pointer-events-none"></div>

            {/* Header */}
            <header className="px-4 md:px-8 py-6 flex flex-col md:flex-row items-center justify-between relative z-50 w-full max-w-7xl mx-auto gap-4">
                <div className="flex items-center gap-8 w-full md:w-auto justify-between md:justify-start">
                    <Logo size="sm" />
                </div>

                <div className="flex-1 w-full max-w-md mx-4">
                    <div className="relative w-full rounded-full p-[1px] bg-gradient-to-r from-[#ff0844] to-[#4facfe]">
                        <div className="bg-[#0b0212] rounded-full flex items-center px-4 py-2 w-full h-full">
                            <span className="text-[#E2E8F0]/50 mr-2">🔍</span>
                            <input type="text" placeholder="Search for items" className="bg-transparent border-none outline-none text-white w-full text-sm placeholder:text-[#E2E8F0]/50" />
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-4 text-sm w-full md:w-auto justify-between md:justify-end">
                    <button 
                        onClick={() => setIsLocationModalOpen(true)}
                        className="hidden lg:flex items-center gap-2 cursor-pointer bg-white/5 px-4 py-2 rounded-full hover:bg-white/10 transition-colors border border-white/5 active:scale-95"
                    >
                        <span className="text-[#E2E8F0]/80">Deliver to: <span className="text-white font-medium italic underline decoration-[#ff0844]/50 underline-offset-4">{deliveryAddress}</span></span>
                        <span className="text-[10px] ml-1 opacity-50">▼</span>
                    </button>
                    <div className="flex gap-4 items-center">
                        <button 
                            onClick={() => setIsCartOpen(true)}
                            className="relative px-3 py-2 rounded-full hover:bg-white/10 transition-colors flex items-center gap-2 border border-white/10"
                        >
                            <span>🛒</span> <span className="font-bold text-[#ff0844]">{Object.values(quantities).reduce((a, b) => a + b, 0)}</span>
                        </button>
                        <ProfileDropdown role="CUSTOMER" />
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="pt-8 pb-32 px-4 md:px-8 relative z-10 w-full max-w-7xl mx-auto">

                <div className="mb-12">
                    <h1 className="text-4xl md:text-6xl font-black italic tracking-tighter mb-2 underline decoration-[#ff0844] decoration-4 underline-offset-8">
                        FASTER IS BETTER.
                    </h1>
                    <p className="text-white/40 font-mono text-xs uppercase tracking-[0.4em] mt-4">Curated Essentials // Delivered in 10m</p>
                </div>

                {/* Product Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {MOCK_PRODUCTS.map((prod) => (
                        <div key={prod.id} className="bg-white/[0.03] backdrop-blur-md border border-white/10 rounded-[2rem] p-6 group transition-all duration-500 hover:shadow-[0_0_30px_rgba(255,8,68,0.1)] hover:border-[#ff0844]/30 flex flex-col relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#ff0844]/10 to-transparent blur-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>

                            {/* Product Icon */}
                            <div className="w-full aspect-square bg-white/5 rounded-3xl flex items-center justify-center text-7xl mb-6 shadow-inner relative z-10 group-hover:scale-110 transition-transform duration-500">
                                {prod.icon}
                            </div>

                            {/* Info */}
                            <div className="flex flex-col flex-1 relative z-10">
                                <p className="text-[10px] text-[#ff0844] font-bold uppercase tracking-widest mb-1">{prod.category}</p>
                                <h3 className="text-xl font-black tracking-tight leading-tight">{prod.name}</h3>
                                <p className="text-white/60 text-sm mt-1 mb-4 flex items-center gap-1.5 font-medium">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
                                    {prod.store}
                                </p>

                                <div className="mt-auto flex justify-between items-center">
                                    <span className="text-2xl font-black text-white">₹{prod.price}</span>

                                    {/* Action Container */}
                                    <div className="relative h-8 w-24">
                                        {(quantities[prod.id] || 0) === 0 ? (
                                            <button
                                                onClick={() => updateQuantity(prod.id, 1)}
                                                className="absolute inset-0 bg-gradient-to-r from-[#FF007A] to-[#8B5CF6] text-white font-bold text-[10px] uppercase tracking-widest rounded-full shadow-lg shadow-[#FF007A]/20 active:scale-95 transition-all"
                                            >
                                                BUY
                                            </button>
                                        ) : (
                                            <div className="absolute inset-0 flex items-center justify-between bg-white text-black rounded-full px-1 shadow-lg animate-in zoom-in-75 duration-200">
                                                <button
                                                    onClick={() => updateQuantity(prod.id, -1)}
                                                    className="w-6 h-6 flex items-center justify-center font-bold hover:bg-black/5 rounded-full transition-colors"
                                                >
                                                    -
                                                </button>
                                                <span className="font-black text-xs">{quantities[prod.id]}</span>
                                                <button
                                                    onClick={() => updateQuantity(prod.id, 1)}
                                                    className="w-6 h-6 flex items-center justify-center font-bold hover:bg-black/5 rounded-full transition-colors"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Decorative Flash (Preserving layout style) */}
                <div className="mt-20 grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-gradient-to-br from-[#FF007A]/20 to-transparent p-10 rounded-[3rem] border border-[#FF007A]/10 flex flex-col justify-center">
                        <div className="text-4xl font-black italic mb-4 leading-none">NO SUBSCRIPTION.<br />JUST LOGISTICS.</div>
                        <p className="text-white/40 font-mono text-[10px] uppercase tracking-widest">Global Payouts Enabled // 24/7 Dispatch</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/5 rounded-3xl p-6 border border-white/5 flex flex-col justify-end">
                            <span className="text-3xl mb-4">🚀</span>
                            <p className="font-bold text-xs">Lightning Delivery</p>
                        </div>
                        <div className="bg-white/5 rounded-3xl p-6 border border-white/5 flex flex-col justify-end">
                            <span className="text-3xl mb-4">🔒</span>
                            <p className="font-bold text-xs">Secure Verify</p>
                        </div>
                    </div>
                </div>
            </main>

            {/* "PLACE ORDER" FAB */}
            {hasItems && (
                <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-bottom-10 duration-500">
                    <button
                        onClick={handlePlaceOrder}
                        className="group relative overflow-hidden px-10 py-5 rounded-full bg-gradient-to-r from-[#FF007A] to-[#8B5CF6] text-white font-black italic text-sm tracking-widest shadow-[0_20px_40px_rgba(255,0,122,0.6)] hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
                    >
                        PLACE ORDER
                        <span className="opacity-50 text-[10px] bg-white/20 px-2 py-0.5 rounded-full">₹{Object.entries(quantities).reduce((acc, [id, q]) => acc + q * (MOCK_PRODUCTS.find(p => p.id === id)?.price || 0), 0)}</span>

                        {/* Shine effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                    </button>
                </div>
            )}

            {/* Cart Sidebar Modal */}
            {isCartOpen && (
                <div className="fixed inset-0 z-[200] flex justify-end">
                    <div 
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm cursor-pointer" 
                        onClick={() => setIsCartOpen(false)}
                    ></div>
                    
                    <div className="relative w-full max-w-md bg-[#0b0212]/95 backdrop-blur-3xl border-l border-white/5 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                        {/* Header */}
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                            <h2 className="text-xl font-black tracking-tight flex items-center gap-2 text-white">
                                🛒 Your Cart
                            </h2>
                            <button 
                                onClick={() => setIsCartOpen(false)} 
                                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white"
                            >
                                ✕
                            </button>
                        </div>
                        
                        {/* Items */}
                        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                            {!hasItems ? (
                                <div className="h-full flex flex-col items-center justify-center text-white/50 space-y-4">
                                    <span className="text-6xl opacity-50">🛍️</span>
                                    <p className="font-bold tracking-widest text-xs uppercase opacity-70">Your cart is empty</p>
                                </div>
                            ) : (
                                Object.entries(quantities).filter(([_, qty]) => qty > 0).map(([id, qty]) => {
                                    const prod = MOCK_PRODUCTS.find(p => p.id === id);
                                    if (!prod) return null;
                                    return (
                                        <div key={id} className="flex gap-4 p-4 rounded-3xl bg-white/5 border border-white/5 items-center hover:bg-white/10 transition-colors">
                                            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-3xl shrink-0 shadow-inner">
                                                {prod.icon}
                                            </div>
                                            <div className="flex-1">
                                                <h4 className="font-bold border-white/5 text-sm mb-1 text-white truncate max-w-[120px]">{prod.name}</h4>
                                                <p className="text-[#ff0844] font-black">₹{prod.price}</p>
                                            </div>
                                            
                                            <div className="flex items-center bg-[#0b0212] rounded-full p-1 border border-white/10 shadow-inner">
                                                <button 
                                                    onClick={() => updateQuantity(id, -1)} 
                                                    className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center font-bold text-white transition-colors"
                                                >
                                                    -
                                                </button>
                                                <span className="font-black text-xs w-6 text-center text-white">{qty}</span>
                                                <button 
                                                    onClick={() => updateQuantity(id, 1)} 
                                                    className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center font-bold text-[#ff0844] transition-colors"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {/* Footer Checkout */}
                        {hasItems && (
                            <div className="p-6 border-t border-white/5 bg-black/40">
                                <div className="flex justify-between items-center mb-6 px-2">
                                    <span className="text-xs font-bold tracking-widest uppercase text-white/60">Total Amount</span>
                                    <span className="text-3xl font-black text-white">
                                        ₹{Object.entries(quantities).reduce((acc, [id, q]) => acc + q * (MOCK_PRODUCTS.find(p => p.id === id)?.price || 0), 0)}
                                    </span>
                                </div>
                                <button
                                    onClick={() => {
                                        setIsCartOpen(false);
                                        handlePlaceOrder();
                                    }}
                                    className="w-full py-5 rounded-2xl font-black text-[10px] tracking-[0.2em] uppercase text-white bg-gradient-to-r from-[#FF007A] to-[#8B5CF6] hover:opacity-90 transition-all shadow-[0_0_30px_rgba(255,0,122,0.4)] hover:shadow-[0_0_40px_rgba(255,0,122,0.6)]"
                                >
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
                    <div 
                        className="absolute inset-0 bg-black/80 backdrop-blur-md cursor-pointer" 
                        onClick={() => setIsLocationModalOpen(false)}
                    ></div>
                    
                    <div className="relative w-full max-w-2xl bg-[#0b0212] border border-white/10 rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
                        {/* Header */}
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5 relative z-10">
                            <div>
                                <h2 className="text-xl font-black tracking-tight text-white mb-1">
                                    Set Delivery Location
                                </h2>
                                <p className="text-[#94A3B8] text-xs font-mono uppercase tracking-widest">Tap the map to drop a pin</p>
                            </div>
                            <button 
                                onClick={() => setIsLocationModalOpen(false)} 
                                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white"
                            >
                                ✕
                            </button>
                        </div>
                        
                        {/* Map Container */}
                        <div className="h-[400px] w-full bg-[#1a1a1a] relative z-0">
                            <MapContainer 
                                center={deliveryPosition} 
                                zoom={15} 
                                scrollWheelZoom={true} 
                                className="w-full h-full"
                                zoomControl={false}
                            >
                                <TileLayer
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                />
                                <LocationSelector />
                            </MapContainer>
                            {/* Inner Shadow overlay */}
                            <div className="absolute inset-0 ring-1 ring-inset ring-white/10 pointer-events-none rounded-[inherit] z-[400]"></div>
                        </div>

                        {/* Footer Location Input */}
                        <div className="p-6 border-t border-white/5 bg-black/40 relative z-10 flex flex-col gap-4">
                            <div>
                                <label className="block text-xs font-bold tracking-widest uppercase text-white/50 mb-2">Address Details (Optional)</label>
                                <input 
                                    type="text" 
                                    value={deliveryAddress}
                                    onChange={(e) => setDeliveryAddress(e.target.value)}
                                    placeholder="Apt, Floor, Building Name..." 
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-[#FF007A]/50 transition-colors placeholder:text-white/20"
                                />
                            </div>
                            
                            <button
                                onClick={() => setIsLocationModalOpen(false)}
                                className="w-full py-4 rounded-xl font-black text-xs tracking-[0.2em] uppercase text-white bg-white/10 hover:bg-white/20 transition-all border border-white/10 mt-2"
                            >
                                Confirm Location
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
