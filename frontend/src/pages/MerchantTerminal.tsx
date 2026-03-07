import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { createClient } from '@supabase/supabase-js';
import Logo from '../components/Logo';
import ProfileDropdown from '../components/ProfileDropdown';

// Temporary inline supabase init for realtime
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder';
const supabase = createClient(supabaseUrl, supabaseKey);

const MOCK_ORDERS = [
    {
        id: 'Q-453',
        customer: 'A. Sharma',
        phone: '+91 98765 43210',
        address: 'H-Block, Sector 12, Noida, Uttar Pradesh 201301',
        status: 'In Transit',
        total: 1250.00,
        items: [
            { name: 'Organic Avocados', qty: 2, price: 300 },
            { name: 'Tomato - Hybrid', qty: 5, price: 225 },
            { name: 'Daily Milk - 1L', qty: 2, price: 130 }
        ],
        timeline: ['Order Placed', 'Preparing', 'Rider Assigned', 'Out for Delivery']
    },
    {
        id: 'Q-454',
        customer: 'M. Patel',
        phone: '+91 91234 56789',
        address: 'Flat 402, Green Villa, Phase 3, Gurugram, Haryana 122001',
        status: 'Preparing',
        total: 840.50,
        items: [
            { name: 'AA Batteries - Duracell', qty: 2, price: 240 },
            { name: 'Basmati Rice - 5kg', qty: 1, price: 450 },
            { name: 'Organic Honey', qty: 1, price: 150.50 }
        ],
        timeline: ['Order Placed', 'Preparing']
    },
    {
        id: 'Q-455',
        customer: 'S. Singh',
        phone: '+91 88888 77777',
        address: 'B-24, Residency Road, Shanti Nagar, Bengaluru, Karnataka 560025',
        status: 'Order Placed',
        total: 2150.00,
        items: [
            { name: 'Premium Coffee Beans', qty: 3, price: 1800 },
            { name: 'Dark Chocolate 70%', qty: 5, price: 350 }
        ],
        timeline: ['Order Placed']
    },
];

const SALES_HISTORY = [
    { id: 'S-1001', product: 'Tomato - Hybrid', unitPrice: 45, qty: 3, date: '2026-03-07 10:30 AM', customer: 'A. Sharma', address: 'H-Block, Sector 12, Noida' },
    { id: 'S-1002', product: 'AA Batteries - Duracell', unitPrice: 120, qty: 1, date: '2026-03-07 11:15 AM', customer: 'M. Patel', address: 'Flat 402, Green Villa, Gurugram' },
    { id: 'S-1003', product: 'Organic Avocados', unitPrice: 150, qty: 2, date: '2026-03-07 12:45 PM', customer: 'S. Singh', address: 'B-24, Residency Road, Bengaluru' },
    { id: 'S-1004', product: 'Daily Milk - 1L', unitPrice: 65, qty: 4, date: '2026-03-07 02:20 PM', customer: 'R. Verma', address: 'Street 5, Model Town, Delhi' },
    { id: 'S-1005', product: 'Basmati Rice - 5kg', unitPrice: 450, qty: 1, date: '2026-03-07 04:10 PM', customer: 'J. Kaur', address: 'Sector 34, Chandigarh' },
];

const CATEGORY_MAP: Record<string, string[]> = {
    'Fresh Produce': ['Vegetable', 'Fruit', 'Herbs'],
    'Daily Dairy': ['Milk/Curd', 'Cheese/Butter', 'Eggs'],
    'Snack & Sips': ['Chips/Crisps', 'Biscuits', 'Namkeen'],
    'Beverages': ['Cold Drinks', 'Juices', 'Tea/Coffee'],
    'Meat & Seafood': ['Chicken', 'Mutton', 'Fish/Seafood'],
    'Bakery': ['Breads', 'Cakes/Muffins', 'Buns/Pav']
};

export default function MerchantTerminal() {
    const { tab } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const validTabs = ['dashboard', 'orders', 'inventory', 'analytics'];
    const currentTab = tab && validTabs.includes(tab.toLowerCase()) ? tab.toLowerCase() : 'dashboard';
    const activeTab = currentTab.charAt(0).toUpperCase() + currentTab.slice(1);

    const [isNavigating, setIsNavigating] = useState(false);
    const [orders, setOrders] = useState(MOCK_ORDERS);

    const handleUpdateOrderStatus = (orderId: string, newStatus: string) => {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus, timeline: [...o.timeline, newStatus] } : o));
    };

    const handleNavigate = (path: string, state?: any) => {
        setIsNavigating(true);
        setTimeout(() => {
            navigate(path, { state });
            setIsNavigating(false);
        }, 500); // Clima Guard AI feel transition pulse
    };

    return (
        <div className="min-h-screen bg-[#0b0212] text-white font-sans overflow-hidden relative">
            {/* Loading Pulse Transition Animation */}
            {isNavigating && (
                <div className="absolute inset-0 z-50 pointer-events-none bg-black/60 backdrop-blur-md flex items-center justify-center transition-all duration-300">
                    <div className="w-24 h-24 rounded-full border-4 border-t-[#ff0844] border-r-[#8B5CF6] border-b-transparent border-l-transparent animate-spin"></div>
                </div>
            )}

            {/* Ambient Background Glows */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#ff0844]/10 blur-[120px] rounded-full pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#4facfe]/10 blur-[120px] rounded-full pointer-events-none"></div>

            {/* Header */}
            <header className="px-4 md:px-8 py-4 flex items-center justify-between relative z-20 border-b border-white/5">
                <div className="flex items-center gap-8">
                    <Logo size="sm" />
                    <nav className="hidden lg:flex gap-6 text-sm text-[#E2E8F0]/70">
                        {['Dashboard', 'Orders', 'Inventory', 'Analytics'].map(t => (
                            <button
                                key={t}
                                onClick={() => handleNavigate(`/merchant/${t.toLowerCase()}`)}
                                className={`hover:text-white transition-colors pb-1 ${activeTab === t ? 'text-white border-b-2 border-[#4facfe] font-semibold tracking-wide' : 'tracking-wide'}`}
                            >
                                {t}
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="flex-1 max-w-md mx-8 hidden md:block">
                    <div className="relative w-full rounded-full p-[1px] bg-gradient-to-r from-[#ff0844]/50 to-[#4facfe]/50 hover:from-[#ff0844] hover:to-[#4facfe] transition-all">
                        <div className="bg-[#161616] rounded-full flex items-center px-4 py-2 w-full h-full">
                            <span className="text-[#E2E8F0]/50 mr-2">🔍</span>
                            <input type="text" placeholder="Search orders, inventory, customers..." className="bg-transparent border-none outline-none text-white w-full text-sm placeholder:text-[#E2E8F0]/50" />
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <button className="p-2 rounded-full hover:bg-white/10 transition-colors border border-white/20 relative">
                        🔔
                        <span className="absolute top-0 right-0 w-2 h-2 bg-[#ff0844] rounded-full"></span>
                    </button>
                    <ProfileDropdown role="MERCHANT_PRO" />
                </div>
            </header>

            <main className="p-4 md:p-8 relative z-10 w-full max-w-[1400px] mx-auto overflow-y-auto h-[calc(100vh-80px)] scrollbar-hide print:hidden">
                {activeTab === 'Dashboard' && <DashboardView onNavigate={handleNavigate} orders={orders} />}
                {activeTab === 'Orders' && <OrdersView orders={orders} onUpdateStatus={handleUpdateOrderStatus} />}
                {activeTab === 'Inventory' && <InventoryView focusState={location.state?.focus} />}
                {activeTab === 'Analytics' && <AnalyticsView />}
            </main>

            {/* Print-Only Report Component */}
            <div className="hidden print:block fixed inset-0 bg-white z-[9999]">
                <SalesReport />
            </div>
        </div>
    );
}

function DashboardView({ onNavigate, orders }: { onNavigate: (path: string, state?: any) => void, orders: any[] }) {
    return (
        <div className="flex flex-col items-center">
            {/* Hero Section */}
            <div className="text-center mb-16 relative w-full pt-8">
                <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight drop-shadow-lg leading-tight">
                    Manage your store.<br />Deliver faster.
                </h1>

                {/* Floating Mockups */}
                <div className="absolute top-0 left-[10%] bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-2xl transform -rotate-12 hidden lg:flex flex-col items-center w-48">
                    <p className="text-[10px] text-white/50 w-full flex justify-between">Daily Sales (Today) <span>📶</span></p>
                    <div className="w-full h-16 mt-2 relative">
                        <svg viewBox="0 0 100 30" className="w-full h-full overflow-visible">
                            <path d="M0,25 L10,20 L20,28 L30,15 L40,25 L50,5 L60,18 L70,22 L80,10 L90,20 L100,5" fill="none" stroke="#8B5CF6" strokeWidth="2" strokeLinejoin="round" />
                            <circle cx="50" cy="5" r="3" fill="#ff0844" className="animate-pulse" />
                        </svg>
                        <div className="absolute inset-0 bg-gradient-to-t from-[#8B5CF6]/20 to-transparent pointer-events-none"></div>
                    </div>
                </div>

                <div className="absolute top-10 right-[15%] bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-2xl transform rotate-6 hidden lg:flex flex-col items-center w-32">
                    <span className="absolute top-2 right-2 bg-white/10 backdrop-blur-md text-white/70 text-[8px] px-2 py-0.5 rounded-full border border-white/10">Timer</span>
                    <div className="relative text-3xl flex items-center justify-center w-16 h-16 bg-[#161616] rounded-full border-2 border-t-[#ff0844] border-r-[#8B5CF6] border-b-white/10 border-l-white/10 mt-4 animate-spin-slow">
                        <span className="absolute inset-0 flex items-center justify-center text-[#E2E8F0] font-bold text-[10px] animate-reverse-spin">14 Min</span>
                    </div>
                    <p className="text-[10px] mt-4 text-[#E2E8F0]/70">Live Network ETA</p>
                </div>
            </div>

            {/* Dashboard Grid */}
            <div className="w-full grid grid-cols-1 lg:grid-cols-4 gap-6 mt-16">

                {/* Store Analytics */}
                <div className="lg:col-span-1 space-y-4">
                    <h2 className="text-lg font-bold mb-4">Store Analytics</h2>
                    <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
                        <div 
                            onClick={() => onNavigate('/merchant/orders')}
                            className="bg-white/[0.03] p-5 rounded-3xl border border-[#4facfe]/30 hover:border-[#4facfe] transition-colors shadow-[0_0_15px_rgba(79,172,254,0.1)] relative cursor-pointer"
                        >
                            <h3 className="text-sm font-semibold mb-2">Today's Orders</h3>
                            <div className="text-5xl text-center py-4 drop-shadow-lg">🛍️</div>
                            <div className="flex justify-between items-end">
                                <span className="text-3xl font-bold">48</span>
                                <span className="text-green-400 text-sm font-bold">+5%</span>
                            </div>
                        </div>

                        <div 
                            onClick={() => onNavigate('/merchant/analytics')}
                            className="bg-white/[0.03] p-5 rounded-3xl border border-[#4facfe]/30 hover:border-[#4facfe] transition-colors relative box-border shadow-[0_0_15px_rgba(79,172,254,0.1)] cursor-pointer"
                        >
                            <h3 className="text-sm font-semibold mb-2">Revenue</h3>
                            <div className="text-5xl text-center py-4 drop-shadow-lg">🪙</div>
                            <div className="flex justify-between items-end">
                                <span className="text-3xl font-bold">₹12,450</span>
                                <span className="text-green-400 text-sm font-bold">+8%</span>
                            </div>
                        </div>

                        <div 
                            onClick={() => onNavigate('/merchant/inventory')}
                            className="bg-white/[0.03] p-5 rounded-3xl border border-white/10 hover:border-[#4facfe] transition-colors hover:shadow-[0_0_15px_rgba(79,172,254,0.1)] relative cursor-pointer"
                        >
                            <h3 className="text-sm font-semibold mb-2">Inventory Status</h3>
                            <div className="text-5xl text-center py-4 drop-shadow-lg">📦</div>
                            <div className="flex flex-col">
                                <span className="text-2xl font-bold">94% Stocked</span>
                                <span className="text-[#ff0844] text-xs mt-1">3 Low Alerts</span>
                            </div>
                        </div>


                    </div>
                </div>

                {/* Center Column: Order Management */}
                <div className="lg:col-span-2 space-y-4">
                    <h2 className="text-lg font-bold mb-4">Order Management</h2>
                    <div className="bg-white/[0.02] p-5 rounded-[2rem] border border-white/10 flex flex-col gap-4">
                        {orders.map((order, i) => (
                            <div
                                key={i}
                                onClick={() => onNavigate('/merchant/orders')}
                                className={`p-4 rounded-2xl border bg-[#0b0212] transition-all cursor-pointer shadow-[0_0_10px_rgba(255,255,255,0.02)] flex flex-wrap justify-between items-center gap-4
                                    ${order.status === 'In Transit' ? 'border-[#ff0844]/50 hover:border-[#ff0844]' : 'border-[#4facfe]/50 hover:border-[#4facfe]'}`}
                            >
                                <div>
                                    <p className="text-[10px] text-white/50 mb-1">Order ID</p>
                                    <p className="font-bold">{order.id}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-white/50 mb-1">Customer</p>
                                    <p className="font-bold">{order.customer}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-white/50 mb-1">Order Status</p>
                                    <p className="font-bold flex items-center gap-2 text-[#4facfe]">
                                        {order.status}
                                        <span className={`w-2 h-2 rounded-full animate-pulse ${order.status === 'In Transit' ? 'bg-[#ff0844]' : 'bg-[#4facfe]'}`}></span>
                                    </p>
                                </div>
                                <div className="hidden sm:block">
                                    <p className="text-[10px] text-white/50 mb-1">Total</p>
                                    <p className="font-bold">₹{order.total.toFixed(2)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Column: Inventory Panel & Quick Actions */}
                <div className="lg:col-span-1 space-y-6">
                    <div>
                        <h2 className="text-lg font-bold mb-4 flex justify-between items-center">Inventory Panel <span className="text-white/50 tracking-widest leading-none">•••</span></h2>
                        <div className="bg-white/[0.03] p-5 rounded-[2rem] border border-white/10 space-y-5">
                            {[
                                { cat: 'Fresh Produce', icon: '🍎', alert: false, width: 'w-[75%]', color: 'bg-[#4facfe]' },
                                { cat: 'Daily Dairy', icon: '🥛', alert: true, width: 'w-[40%]', color: 'bg-gradient-to-r from-[#4facfe] to-[#ff0844]' },
                                { cat: 'Snack & Sips', icon: '🍿', alert: true, width: 'w-[30%]', color: 'bg-gradient-to-r from-[#4facfe] to-[#ff0844]' },
                            ].map((item, i) => (
                                <div key={i} className="bg-[#161616] rounded-xl p-3 border border-white/5 relative">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-white/5 p-2 rounded-lg">{item.icon}</div>
                                            <p className="font-bold text-sm">{item.cat}</p>
                                        </div>
                                        <p className={`text-[10px] ${item.alert ? 'text-[#ff0844]' : 'text-[#4facfe]'}`}>{item.alert && '⚠️'} Mini-Alerts</p>
                                    </div>
                                    <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                                        <div className={`h-full ${item.width} ${item.color} rounded-full`}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h2 className="text-lg font-bold mb-4">Quick Actions</h2>
                        <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => onNavigate('/merchant/inventory', { focus: 'add' })} className="p-4 rounded-2xl border border-white/20 bg-gradient-to-r from-[#ff0844]/20 to-[#8B5CF6]/20 hover:from-[#ff0844]/40 hover:to-[#8B5CF6]/40 transition-all shadow-[0_0_15px_rgba(255,8,68,0.15)] flex items-center justify-center gap-2 group backdrop-blur-md">
                                <span className="bg-white/10 p-1.5 rounded-full text-xs group-hover:scale-110 transition-transform">➕</span>
                                <span className="text-xs font-bold whitespace-nowrap md:hidden lg:block">Add Product</span>
                            </button>

                            <button onClick={() => onNavigate('/merchant/inventory', { focus: 'edit' })} className="p-4 rounded-2xl border border-white/20 bg-gradient-to-r from-[#ff0844]/20 to-[#8B5CF6]/20 hover:from-[#ff0844]/40 hover:to-[#8B5CF6]/40 transition-all shadow-[0_0_15px_rgba(255,8,68,0.15)] flex items-center justify-center gap-2 group backdrop-blur-md">
                                <span className="bg-white/10 p-1.5 rounded-full text-xs group-hover:scale-110 transition-transform">⬆️</span>
                                <span className="text-xs font-bold whitespace-nowrap md:hidden lg:block">Update Stock</span>
                            </button>

                            <button onClick={() => onNavigate('/merchant/orders')} className="p-4 rounded-2xl border border-white/20 bg-gradient-to-r from-[#ff0844]/20 to-[#8B5CF6]/20 hover:from-[#ff0844]/40 hover:to-[#8B5CF6]/40 transition-all shadow-[0_0_15px_rgba(255,8,68,0.15)] flex items-center justify-center gap-2 group backdrop-blur-md">
                                <span className="bg-white/10 p-1.5 rounded-full text-xs group-hover:scale-110 transition-transform">☑️</span>
                                <span className="text-xs font-bold whitespace-nowrap md:hidden lg:block">View Orders</span>
                            </button>

                            <button onClick={() => onNavigate('/merchant/analytics')} className="p-4 rounded-2xl border border-white/20 bg-gradient-to-r from-[#ff0844]/20 to-[#8B5CF6]/20 hover:from-[#ff0844]/40 hover:to-[#8B5CF6]/40 transition-all shadow-[0_0_15px_rgba(255,8,68,0.15)] flex items-center justify-center gap-2 group backdrop-blur-md">
                                <span className="bg-white/10 p-1.5 rounded-full text-xs group-hover:scale-110 transition-transform">📊</span>
                                <span className="text-xs font-bold whitespace-nowrap md:hidden lg:block">View Reports</span>
                            </button>
                        </div>
                    </div>
                </div>

            </div>

            <footer className="mt-20 text-center text-white/30 text-xs pb-4">
                Company in sinc. - All rights reserved.
            </footer>
        </div>
    );
}

// Sub-Pages Reusing Old Code

function OrdersView({ orders, onUpdateStatus }: { orders: any[], onUpdateStatus: (id: string, status: string) => void }) {
    const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
    const selectedOrder = orders.find(o => o.id === selectedOrderId);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[calc(100vh-160px)]">
            {/* Master View: Order List */}
            <div className="lg:col-span-1 flex flex-col gap-4 overflow-y-auto pr-2 scrollbar-hide">
                <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                    <span className="text-[#4facfe]">📦</span> Active Orders
                </h2>
                {orders.map((order) => (
                    <div
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className={`p-5 rounded-2xl border transition-all cursor-pointer group relative overflow-hidden backdrop-blur-md
                            ${selectedOrderId === order.id
                                ? 'bg-white/10 border-[#8B5CF6] shadow-[0_0_20px_rgba(139,92,246,0.3)]'
                                : 'bg-white/[0.03] border-white/10 hover:border-white/30 hover:bg-white/[0.05]'}`}
                    >
                        <div className="flex justify-between items-start mb-3">
                            <div>
                                <p className="text-[10px] text-white/40 font-mono tracking-widest uppercase">Order ID</p>
                                <p className="text-lg font-black tracking-tighter">{order.id}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] text-white/40 font-mono tracking-widest uppercase">Total</p>
                                <p className="text-lg font-bold text-[#4facfe]">₹{order.total.toFixed(2)}</p>
                            </div>
                        </div>
                        <div className="flex justify-between items-center">
                            <p className="font-bold text-white/80">{order.customer}</p>
                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse border
                                ${order.status === 'In Transit' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                                    order.status === 'Preparing' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                                        'bg-[#ff0844]/20 text-[#ff0844] border-[#ff0844]/30'}`}>
                                {order.status}
                            </span>
                        </div>
                        {selectedOrderId === order.id && (
                            <div className="absolute left-0 top-0 w-1 h-full bg-[#8B5CF6]"></div>
                        )}
                    </div>
                ))}
            </div>

            {/* Detail View: Inspector */}
            <div className="lg:col-span-2 relative">
                {!selectedOrder ? (
                    <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-white/5 rounded-[2.5rem] text-white/20">
                        <span className="text-6xl mb-4 opacity-50">🛡️</span>
                        <p className="text-lg font-bold tracking-widest uppercase">Select an order for deep inspection</p>
                    </div>
                ) : (
                    <div className="h-full bg-[#050505] rounded-[2.5rem] border-[3px] border-[#8B5CF6]/30 shadow-2xl overflow-hidden flex flex-col relative animate-in fade-in zoom-in duration-300">
                        {/* Header Gradient */}
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#ff0844] via-[#8B5CF6] to-[#4facfe]"></div>

                        {/* Close Button */}
                        <button
                            onClick={() => setSelectedOrderId(null)}
                            className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[#ff0844] hover:bg-[#ff0844] hover:text-white transition-all z-20 group"
                        >
                            <span className="font-bold text-xl group-hover:rotate-90 transition-transform">✕</span>
                        </button>

                        <div className="p-8 md:p-12 overflow-y-auto scrollbar-hide">
                            <div className="flex flex-wrap justify-between items-end mb-12 gap-8">
                                <div>
                                    <h3 className="text-4xl font-black tracking-tighter mb-2 flex items-center gap-4">
                                        {selectedOrder.id}
                                        <span className="text-sm font-mono text-white/30 uppercase tracking-[0.3em]">Inspection</span>
                                    </h3>
                                    <div className="flex gap-4">
                                        <span className="bg-white/5 px-4 py-1 rounded-full text-xs font-bold border border-white/10 text-white/60">
                                            {selectedOrder.status}
                                        </span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-white/40 font-mono tracking-widest uppercase mb-1">Final Settlement</p>
                                    <p className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-white/50">₹{selectedOrder.total.toFixed(2)}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
                                {/* Customer Info */}
                                <div className="space-y-6">
                                    <h4 className="text-[#8B5CF6] text-xs font-black uppercase tracking-[0.2em] border-b border-white/5 pb-2">Customer Profile</h4>
                                    <div>
                                        <p className="text-2xl font-bold">{selectedOrder.customer}</p>
                                        <p className="text-[#4facfe] font-mono mt-1">{selectedOrder.phone}</p>
                                    </div>
                                    <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                                        <p className="text-[10px] text-white/40 font-mono uppercase mb-2">Delivery Endpoint</p>
                                        <p className="text-sm leading-relaxed">{selectedOrder.address}</p>
                                    </div>
                                </div>

                                {/* Logistics Stepper */}
                                <div className="space-y-6">
                                    <h4 className="text-[#ff0844] text-xs font-black uppercase tracking-[0.2em] border-b border-white/5 pb-2">Logistics Pipeline</h4>
                                    <div className="relative pl-8 space-y-8">
                                        {['Order Placed', 'Preparing', 'Rider Assigned', 'Out for Delivery'].map((step, i) => {
                                            const isDone = selectedOrder.timeline.includes(step);
                                            return (
                                                <div key={step} className="relative">
                                                    {/* Vertical Line */}
                                                    {i !== 3 && (
                                                        <div className={`absolute left-[-21px] top-6 w-[2px] h-8 ${isDone ? 'bg-[#ff0844]' : 'bg-white/10'}`}></div>
                                                    )}
                                                    {/* Dot */}
                                                    <div className={`absolute left-[-25px] top-1.5 w-3 h-3 rounded-full border-2 
                                                        ${isDone ? 'bg-[#ff0844] border-[#ff0844] shadow-[0_0_10px_#ff0844]' : 'bg-transparent border-white/20'}`}></div>
                                                    <p className={`text-sm font-bold transition-colors ${isDone ? 'text-white' : 'text-white/20'}`}>{step}</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Itemized Breakdown */}
                            <div className="space-y-6">
                                <h4 className="text-[#4facfe] text-xs font-black uppercase tracking-[0.2em] border-b border-white/5 pb-2">Manifest Breakdown</h4>
                                <div className="bg-white/[0.02] border border-white/5 rounded-3xl overflow-hidden">
                                    <table className="w-full text-left">
                                        <thead className="bg-white/5">
                                            <tr>
                                                <th className="px-6 py-4 text-[10px] font-mono uppercase text-white/40">Product</th>
                                                <th className="px-6 py-4 text-[10px] font-mono uppercase text-white/40 text-center">Qty</th>
                                                <th className="px-6 py-4 text-[10px] font-mono uppercase text-white/40 text-right">Subtotal</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {selectedOrder.items.map((item: any, i: number) => (
                                                <tr key={i} className="group hover:bg-white/[0.02] transition-colors">
                                                    <td className="px-6 py-4 font-bold">{item.name}</td>
                                                    <td className="px-6 py-4 text-center font-mono">x{item.qty}</td>
                                                    <td className="px-6 py-4 text-right font-mono font-bold text-[#4facfe]">₹{(item.qty * (item.price / item.qty)).toFixed(2)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Footer Action Hub */}
                        <div className="p-8 border-t border-white/5 bg-[#0a0a0a] flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-2xl">📦</div>
                                <div>
                                    <p className="text-[10px] text-white/40 font-mono tracking-widest uppercase">Current Phase</p>
                                    <p className="font-bold">{selectedOrder.status}</p>
                                </div>
                            </div>

                            <div className="flex gap-4">
                                {selectedOrder.status === 'Order Placed' && (
                                    <button
                                        onClick={() => onUpdateStatus(selectedOrder.id, 'Preparing')}
                                        className="px-8 py-4 rounded-xl bg-[#8B5CF6] hover:bg-[#7c4dff] text-white font-black uppercase text-xs tracking-[0.2em] transition-all shadow-[0_0_20px_rgba(139,92,246,0.4)]"
                                    >
                                        Ready for Pickup
                                    </button>
                                )}
                                <button
                                    className="px-8 py-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white font-black uppercase text-xs tracking-[0.2em] transition-all"
                                >
                                    Contact Rider
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function InventoryView({ focusState }: { focusState?: string }) {
    const addFormRef = useRef<HTMLInputElement>(null);
    const bulkUploadRef = useRef<HTMLDivElement>(null);

    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
    const [statusMessage, setStatusMessage] = useState('');

    // Manual Add State
    const [manualItem, setManualItem] = useState({
        category: '',
        customCategory: '',
        type: '',
        customType: '',
        name: '',
        quantity: 1,
        price: 0
    });
    const [manualStatus, setManualStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
    const [errorDetail, setErrorDetail] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        if (focusState === 'add' && addFormRef.current) {
            addFormRef.current.focus();
        } else if (focusState === 'edit' && bulkUploadRef.current) {
            bulkUploadRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [focusState]);

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setManualStatus('submitting');

        // Mock Merchant ID for Demo
        const demoMerchantId = 'd3b07384-ad4b-47e3-bf77-0a371c6d37dc';

        try {
            const finalCategory = manualItem.category === 'Other' ? manualItem.customCategory : manualItem.category;
            const finalType = manualItem.type === 'Other' ? manualItem.customType : manualItem.type;

            const { error } = await supabase.from('inventory').insert([{
                merchant_id: demoMerchantId,
                category: finalCategory,
                type: finalType,
                name: manualItem.name,
                quantity: parseInt(manualItem.quantity.toString()),
                price: parseFloat(manualItem.price.toString())
            }]);

            if (!error) {
                setManualStatus('success');
                setErrorDetail('');
                setRefreshKey(k => k + 1); // trigger table refresh
                setManualItem({ category: '', customCategory: '', type: '', customType: '', name: '', quantity: 1, price: 0 });
                setTimeout(() => setManualStatus('idle'), 3000);
            } else {
                console.error('Supabase error:', error);
                setErrorDetail(error.message || JSON.stringify(error));
                setManualStatus('error');
            }
        } catch (error: any) {
            console.error('Error adding inventory:', error);
            setErrorDetail(error?.message || 'Unknown error');
            setManualStatus('error');
        }
    };

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (!file) return;

        setUploadStatus('uploading');
        setStatusMessage('Parsing CSV file...');
        setUploadProgress(20);

        try {
            // Parse CSV in the browser using FileReader
            const text = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve(e.target?.result as string);
                reader.onerror = () => reject(new Error('Failed to read file'));
                reader.readAsText(file);
            });

            setUploadProgress(40);
            setStatusMessage('Validating and mapping rows...');

            const lines = text.trim().split('\n');
            if (lines.length < 2) {
                setUploadStatus('error');
                setStatusMessage('CSV file is empty or has no data rows.');
                return;
            }

            // Parse headers (handle BOM and whitespace)
            const headers = lines[0].replace(/^\uFEFF/, '').split(',').map(h => h.trim().toLowerCase());
            const required = ['merchant_id', 'name', 'category', 'price', 'quantity'];
            const missing = required.filter(r => !headers.includes(r));
            if (missing.length > 0) {
                setUploadStatus('error');
                setStatusMessage(`CSV missing required columns: ${missing.join(', ')}`);
                return;
            }

            setUploadProgress(60);

            // Build records from CSV rows
            const records = lines.slice(1).map(line => {
                const values = line.split(',').map(v => v.trim());
                const row: Record<string, string> = {};
                headers.forEach((h, i) => row[h] = values[i] || '');

                return {
                    merchant_id: row['merchant_id'],
                    name: row['name'],
                    category: row['category'],
                    type: row['type'] || null,
                    quantity: parseInt(row['quantity']) || 0,
                    price: parseFloat(row['price']) || 0.0,
                };
            }).filter(r => r.name && r.category && r.merchant_id); // skip blank rows

            if (records.length === 0) {
                setUploadStatus('error');
                setStatusMessage('No valid rows found in CSV. Check the file format.');
                return;
            }

            setUploadProgress(80);
            setStatusMessage(`Uploading ${records.length} items to Supabase...`);

            // Upsert directly into Supabase
            const { error } = await supabase.from('inventory').upsert(records);

            setUploadProgress(100);

            if (!error) {
                setUploadStatus('success');
                setStatusMessage(`✅ Successfully imported ${records.length} items!`);
                setRefreshKey(k => k + 1); // Refresh Live Stock Table
                setTimeout(() => {
                    setUploadStatus('idle');
                    setStatusMessage('');
                    setUploadProgress(0);
                }, 4000);
            } else {
                setUploadStatus('error');
                setStatusMessage(`Supabase error: ${error.message}`);
            }
        } catch (error: any) {
            setUploadStatus('error');
            setStatusMessage(`Error processing file: ${error?.message || 'Unknown error'}`);
        }
    }, [refreshKey]);


    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'text/csv': ['.csv']
        },
        maxFiles: 1
    });

    return (
        <div className="max-w-6xl mx-auto p-6 bg-white/[0.02] rounded-3xl border border-white/10 mt-8 space-y-12">

            {/* Manual Entry Section */}
            <section>
                <h2 className="text-2xl font-bold mb-8 border-b border-white/10 pb-4">Inventory Management Console</h2>
                <form
                    onSubmit={handleManualSubmit}
                    className={`space-y-6 transition-all duration-700 ${focusState === 'add' ? 'bg-[#ff0844]/5 p-6 rounded-2xl border border-[#ff0844]/50 shadow-[0_0_30px_rgba(255,8,68,0.2)]' : ''}`}
                >
                    <div className="grid grid-cols-2 gap-6">
                        <div className="flex flex-col gap-3">
                            <div>
                                <label className="block text-sm mb-2 text-slate-silver/70">Category</label>
                                <select
                                    required
                                    value={manualItem.category}
                                    onChange={(e) => setManualItem({ ...manualItem, category: e.target.value, type: '' })}
                                    className="w-full bg-[#161616] border border-white/20 rounded-xl p-3 focus:border-[#ff0844] focus:outline-none focus:ring-1 focus:ring-[#ff0844] transition-all appearance-none cursor-pointer"
                                >
                                    <option value="" disabled>Select Category</option>
                                    {Object.keys(CATEGORY_MAP).map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                    <option value="Other">Other (Specify)</option>
                                </select>
                            </div>
                            
                            {manualItem.category === 'Other' && (
                                <input
                                    type="text"
                                    required
                                    value={manualItem.customCategory}
                                    onChange={(e) => setManualItem({ ...manualItem, customCategory: e.target.value })}
                                    className="w-full bg-[#161616] border border-[#ff0844]/50 rounded-xl p-3 focus:border-[#ff0844] focus:outline-none focus:ring-1 focus:ring-[#ff0844] transition-all"
                                    placeholder="Type Custom Category"
                                />
                            )}
                        </div>

                        <div className="flex flex-col gap-3">
                            <div>
                                <label className="block text-sm mb-2 text-slate-silver/70">Type</label>
                                <select
                                    required
                                    disabled={!manualItem.category && manualItem.category !== 'Other'}
                                    value={manualItem.type}
                                    onChange={(e) => setManualItem({ ...manualItem, type: e.target.value })}
                                    className="w-full bg-[#161616] border border-white/20 rounded-xl p-3 focus:border-[#4facfe] focus:outline-none focus:ring-1 focus:ring-[#4facfe] transition-all appearance-none cursor-pointer disabled:opacity-50"
                                >
                                    <option value="" disabled>Select Type</option>
                                    {manualItem.category !== 'Other' && CATEGORY_MAP[manualItem.category]?.map(type => (
                                        <option key={type} value={type}>{type}</option>
                                    ))}
                                    <option value="Other">Other (Specify)</option>
                                </select>
                            </div>

                            {manualItem.type === 'Other' && (
                                <input
                                    type="text"
                                    required
                                    value={manualItem.customType}
                                    onChange={(e) => setManualItem({ ...manualItem, customType: e.target.value })}
                                    className="w-full bg-[#161616] border border-[#4facfe]/50 rounded-xl p-3 focus:border-[#4facfe] focus:outline-none focus:ring-1 focus:ring-[#4facfe] transition-all"
                                    placeholder="Type Custom Type"
                                />
                            )}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm mb-2 text-slate-silver/70">Product Name</label>
                        <input
                            type="text"
                            required
                            value={manualItem.name}
                            onChange={(e) => setManualItem({ ...manualItem, name: e.target.value })}
                            className="w-full bg-[#161616] border border-white/20 rounded-xl p-3 focus:border-[#4facfe] focus:outline-none focus:ring-1 focus:ring-[#4facfe] transition-all"
                            placeholder="e.g. Tomato"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm mb-2 text-slate-silver/70">Quantity</label>
                            <input
                                type="number"
                                required
                                value={manualItem.quantity}
                                onChange={(e) => setManualItem({ ...manualItem, quantity: parseInt(e.target.value) })}
                                className="w-full bg-[#161616] border border-white/20 rounded-xl p-3 focus:border-[#4facfe] focus:outline-none focus:ring-1 focus:ring-[#4facfe] transition-all"
                                placeholder="0"
                            />
                        </div>
                        <div>
                            <label className="block text-sm mb-2 text-slate-silver/70">Price (₹)</label>
                            <input
                                type="number"
                                step="0.01"
                                required
                                value={manualItem.price}
                                onChange={(e) => setManualItem({ ...manualItem, price: parseFloat(e.target.value) })}
                                className="w-full bg-[#161616] border border-white/20 rounded-xl p-3 focus:border-[#4facfe] focus:outline-none focus:ring-1 focus:ring-[#4facfe] transition-all"
                                placeholder="0.00"
                            />
                        </div>
                    </div>

                    <div className="pt-4 flex flex-col gap-4">
                        <button
                            type="submit"
                            disabled={manualStatus === 'submitting'}
                            className="w-full py-4 rounded-xl font-bold text-white bg-gradient-to-r from-[#ff0844] to-[#4facfe] shadow-[0_0_20px_rgba(255,8,68,0.2)] hover:shadow-[0_0_30px_rgba(79,172,254,0.4)] transition-all disabled:opacity-50"
                        >
                            {manualStatus === 'submitting' ? '⚡ Processing...' : 'Add Item to Inventory'}
                        </button>

                        {manualStatus === 'success' && (
                            <p className="text-center text-green-400 font-bold animate-pulse">✅ Item Added Successfully!</p>
                        )}
                        {manualStatus === 'error' && (
                            <div className="text-center text-[#ff0844] font-bold">
                                <p>❌ Error adding item.</p>
                                {errorDetail && <p className="text-xs mt-1 font-normal opacity-80 break-words">{errorDetail}</p>}
                            </div>
                        )}
                    </div>
                </form>
            </section>

            {/* CSV Import Section */}
            <section ref={bulkUploadRef} className="pt-8 border-t border-white/10">
                <h3 className="text-xl font-medium mb-4 flex items-center gap-2">
                    <span className="text-[#8B5CF6]">⚡</span> Bulk Upload / Quick Sync
                </h3>

                <div
                    {...getRootProps()}
                    className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-all cursor-pointer group 
                        ${isDragActive ? 'border-[#8B5CF6] bg-[#8B5CF6]/20 scale-[1.02]'
                            : focusState === 'edit' ? 'border-[#8B5CF6] shadow-[0_0_30px_rgba(139,92,246,0.3)] bg-[#8B5CF6]/10'
                                : 'border-white/20 hover:border-[#8B5CF6] hover:bg-[#8B5CF6]/5'}`}
                >
                    <input {...getInputProps()} />
                    <div className="text-5xl mb-4 transition-transform group-hover:-translate-y-2">📁</div>
                    <p className={`text-lg font-medium transition-colors ${isDragActive ? 'text-[#ff0844]' : 'text-slate-silver/70 group-hover:text-[#8B5CF6]'}`}>
                        {isDragActive ? "Drop the CSV file here to begin syncing..." : "Drag & drop your inventory CSV update here, or click to browse"}
                    </p>
                    <p className="text-xs text-slate-silver/40 mt-2">Required columns: merchant_id, name, category, price, quantity</p>

                    {/* Cyber-Gradient Progress Bar */}
                    {uploadStatus === 'uploading' && (
                        <div className="absolute bottom-0 left-0 w-full h-2 bg-white/10 rounded-b-2xl overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-[#ff0844] to-[#8B5CF6] transition-all duration-300"
                                style={{ width: `${uploadProgress}%` }}
                            />
                        </div>
                    )}
                </div>

                {/* Status Feedback */}
                {uploadStatus !== 'idle' && (
                    <div className={`mt-4 p-4 rounded-xl border flex items-center gap-3 backdrop-blur-md ${uploadStatus === 'uploading' ? 'bg-[#8B5CF6]/10 border-[#8B5CF6]/50 text-[#8B5CF6]' :
                        uploadStatus === 'success' ? 'bg-[#4facfe]/10 border-[#4facfe]/50 text-[#4facfe]' :
                            'bg-[#ff0844]/10 border-[#ff0844]/50 text-[#ff0844]'
                        }`}>
                        <span className={uploadStatus === 'uploading' ? 'animate-spin' : ''}>
                            {uploadStatus === 'uploading' ? '🔄' : uploadStatus === 'success' ? '✅' : '❌'}
                        </span>
                        <p className="font-semibold text-sm">{statusMessage}</p>
                    </div>
                )}
            </section>

            {/* Live Stock Table Wrapper */}
            <section className="pt-8 border-t border-white/10">
                <LiveStockTable refreshKey={refreshKey} />
            </section>
        </div>
    )
}

function LiveStockTable({ refreshKey }: { refreshKey?: number }) {
    const [inventory, setInventory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Initial Fetch & Realtime Subscription
    useEffect(() => {
        const fetchInventory = async () => {
            setLoading(true);
            try {
                // Fetch directly from Supabase instead of python backend
                const { data, error } = await supabase.from('inventory').select('*');
                if (!error && data) {
                    setInventory(data);
                } else if (error) {
                    console.error("Supabase fetch error:", error);
                }
            } catch (err) {
                console.error("Failed to fetch initial inventory", err);
            } finally {
                setLoading(false);
            }
        };

        fetchInventory();

        // Setup Supabase Realtime Channel
        const channel = supabase.channel('schema-db-changes')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'inventory' },
                (payload) => {
                    console.log('Realtime Update Received:', payload);

                    if (payload.eventType === 'INSERT') {
                        setInventory(prev => [...prev, payload.new]);
                    } else if (payload.eventType === 'UPDATE') {
                        setInventory(prev => prev.map(item => item.id === payload.new.id ? payload.new : item));
                    } else if (payload.eventType === 'DELETE') {
                        setInventory(prev => prev.filter(item => item.id !== payload.old.id));
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [refreshKey]);

    if (loading) {
        return <div className="p-8 text-center text-slate-silver/50 animate-pulse">Syncing stock database...</div>;
    }

    return (
        <div className="bg-black/40 backdrop-blur-md rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-white/10 bg-white/5 flex justify-between items-center">
                <h3 className="text-xl font-bold flex items-center gap-2">
                    <span className="text-[#4facfe] animate-pulse">🟢</span> Live Stock Database
                </h3>
                <p className="text-xs text-slate-silver/50 flex gap-2 items-center">
                    <span className="w-2 h-2 rounded-full bg-[#ff0844]"></span> implies Low Stock (&lt; 5 units)
                </p>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-[#161616] text-[#94A3B8] font-mono uppercase tracking-wider text-xs">
                        <tr>
                            <th className="px-6 py-4 font-semibold">Item Name</th>
                            <th className="px-6 py-4 font-semibold">Category</th>
                            <th className="px-6 py-4 font-semibold">Type Focus</th>
                            <th className="px-6 py-4 font-semibold text-right">Qty</th>
                            <th className="px-6 py-4 font-semibold text-right">Price</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {inventory.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-8 text-center text-slate-silver/40">
                                    No items found. Upload a CSV to populate.
                                </td>
                            </tr>
                        ) : (
                            inventory.map((item, idx) => {
                                const isLowStock = item.quantity < 5;
                                return (
                                    <tr key={item.id || idx} className="hover:bg-white/[0.02] transition-colors group">
                                        <td className="px-6 py-4 font-bold text-white group-hover:text-[#4facfe] transition-colors">
                                            {item.name}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="bg-white/10 px-2 py-1 rounded text-xs border border-white/5">{item.category}</span>
                                        </td>
                                        <td className="px-6 py-4 text-slate-silver/70">
                                            {item.type || '-'}
                                        </td>
                                        <td className={`px-6 py-4 text-right font-mono font-bold ${isLowStock ? 'text-[#ff0844] drop-shadow-[0_0_5px_rgba(255,8,68,0.8)]' : 'text-white'}`}>
                                            {item.quantity}
                                        </td>
                                        <td className="px-6 py-4 text-right font-mono text-[#8B5CF6]">
                                            ₹{parseFloat(item.price).toFixed(2)}
                                        </td>
                                    </tr>
                                )
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// Print-Ready Sales Report Component
function SalesReport() {
    const totalRevenue = SALES_HISTORY.reduce((acc, curr) => acc + (curr.unitPrice * curr.qty), 0);
    const taxRate = 0.05; // 5% Platform Fee/Tax
    const taxAmount = totalRevenue * taxRate;
    const grandTotal = totalRevenue - taxAmount;

    return (
        <div className="bg-white text-black p-10 font-sans min-h-screen">
            {/* Document Header */}
            <div className="flex justify-between items-start mb-2">
                <h1 className="text-xl font-extrabold uppercase tracking-tighter">HyperLocal Merchant Sales Report</h1>
                <div className="text-right text-sm">
                    <p><span className="font-bold">Date:</span> {new Date().toLocaleDateString()}</p>
                    <p><span className="font-bold">Merchant ID:</span> MERCHANT_DEMO_001</p>
                </div>
            </div>
            <div className="h-[2px] bg-black w-full mb-8"></div>

            {/* Sales Data Table */}
            <table className="w-full border-collapse border border-black mb-10">
                <thead>
                    <tr className="bg-black text-white">
                        <th className="border border-black px-4 py-2 text-left">Date</th>
                        <th className="border border-black px-4 py-2 text-left">Product Name</th>
                        <th className="border border-black px-4 py-2 text-right">Qty</th>
                        <th className="border border-black px-4 py-2 text-right">Unit Price</th>
                        <th className="border border-black px-4 py-2 text-right">Total</th>
                        <th className="border border-black px-4 py-2 text-left">Customer Address</th>
                    </tr>
                </thead>
                <tbody>
                    {SALES_HISTORY.map((item, index) => (
                        <tr key={item.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-100'}>
                            <td className="border border-black px-4 py-2 text-xs">{item.date.split(' ')[0]}</td>
                            <td className="border border-black px-4 py-2 font-bold">{item.product}</td>
                            <td className="border border-black px-4 py-2 text-right font-mono">{item.qty}</td>
                            <td className="border border-black px-4 py-2 text-right font-mono">₹{item.unitPrice.toFixed(2)}</td>
                            <td className="border border-black px-4 py-2 text-right font-mono font-bold">₹{(item.unitPrice * item.qty).toFixed(2)}</td>
                            <td className="border border-black px-4 py-2 text-xs">{item.address}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Revenue Summary Footer */}
            <div className="flex flex-col items-end gap-2 w-full">
                <div className="w-1/3 border-t border-black pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                        <span>Subtotal:</span>
                        <span className="font-mono">₹{totalRevenue.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm italic text-gray-600">
                        <span>Tax / Platform Fee (5%):</span>
                        <span className="font-mono">₹{taxAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xl font-extrabold border-b-[3px] border-double border-black pb-1 mt-4">
                        <span className="uppercase">Total Revenue</span>
                        <span className="font-mono">₹{grandTotal.toLocaleString()}</span>
                    </div>
                </div>
            </div>

            <div className="mt-20 text-[10px] text-gray-500 uppercase tracking-widest text-center border-t border-gray-100 pt-4">
                This is an electronically generated official document of HyperLocal Platforms.
            </div>
        </div>
    );
}

function AnalyticsView() {
    const [showPrintPreview, setShowPrintPreview] = useState(false);



    const totalRevenue = SALES_HISTORY.reduce((acc, curr) => acc + (curr.unitPrice * curr.qty), 0);
    const totalOrders = SALES_HISTORY.length;

    return (
        <div className="max-w-6xl mx-auto mt-8 flex flex-col gap-12">
            {/* Header Section */}
            <div className="w-full flex justify-between items-end">
                <div>
                    <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#ff0844] to-[#8B5CF6] drop-shadow-[0_0_15px_rgba(255,8,68,0.3)]">
                        Sales Intelligence
                    </h2>
                    <p className="text-white/40 mt-1 font-mono uppercase tracking-[0.2em] text-[10px]">Real-time performance ledger</p>
                </div>
                <div className="flex gap-4">
                    <button
                        onClick={() => setShowPrintPreview(true)}
                        className="px-6 py-4 rounded-xl font-bold text-white bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center gap-2"
                    >
                        <span>👁️</span> Preview Report
                    </button>
                </div>
            </div>

            {/* Print Preview Modal */}
            {
                showPrintPreview && (
                    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex flex-col items-center justify-center p-8">
                        <div className="w-full max-w-4xl bg-white rounded-t-3xl p-4 flex justify-between items-center border-b border-gray-200">
                            <span className="text-black font-bold uppercase text-xs tracking-widest">Report Preview Mode</span>
                            <div className="flex gap-2">
                                <button onClick={() => window.print()} className="px-4 py-2 bg-black text-white text-xs font-bold rounded-lg hover:bg-gray-800 transition-all">Print / Export</button>
                                <button onClick={() => setShowPrintPreview(false)} className="px-4 py-2 bg-red-50 text-red-600 text-xs font-bold rounded-lg hover:bg-red-100 transition-all">Close</button>
                            </div>
                        </div>
                        <div className="w-full max-w-4xl h-[80vh] overflow-y-auto shadow-2xl scale-[0.95] origin-top">
                            <SalesReport />
                        </div>
                        <p className="text-white/40 text-[10px] mt-4 font-mono">SCALED PREVIEW ONLY. REAL OUTPUT USES SYSTEM DIALOG.</p>
                    </div>
                )
            }

            {/* Analytical Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white/5 backdrop-blur-xl p-8 rounded-[2rem] border border-white/10 hover:border-[#8B5CF6]/50 transition-all group relative overflow-hidden">
                    <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#8B5CF6]/10 blur-3xl group-hover:bg-[#8B5CF6]/20 transition-all"></div>
                    <p className="text-white/50 text-xs font-mono mb-4 uppercase tracking-widest">Total Revenue</p>
                    <h3 className="text-4xl font-bold text-white group-hover:drop-shadow-[0_0_10px_rgba(139,92,246,0.6)] transition-all">
                        ₹{totalRevenue.toLocaleString()}
                    </h3>
                    <div className="mt-4 flex items-center gap-2 text-green-400 text-xs">
                        <span className="animate-bounce">↑</span> 12.5% from last month
                    </div>
                </div>

                <div className="bg-white/5 backdrop-blur-xl p-8 rounded-[2rem] border border-white/10 hover:border-[#ff0844]/50 transition-all group relative overflow-hidden">
                    <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#ff0844]/10 blur-3xl group-hover:bg-[#ff0844]/20 transition-all"></div>
                    <p className="text-white/50 text-xs font-mono mb-4 uppercase tracking-widest">Total Orders</p>
                    <h3 className="text-4xl font-bold text-white group-hover:drop-shadow-[0_0_10px_rgba(255,8,122,0.6)] transition-all">
                        {totalOrders}
                    </h3>
                    <div className="mt-4 flex items-center gap-2 text-green-400 text-xs text-white/40">
                        Successful Deliveries
                    </div>
                </div>

                <div className="bg-white/5 backdrop-blur-xl p-8 rounded-[2rem] border border-white/10 hover:border-[#4facfe]/50 transition-all group relative overflow-hidden">
                    <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#4facfe]/10 blur-3xl group-hover:bg-[#4facfe]/20 transition-all"></div>
                    <p className="text-white/50 text-xs font-mono mb-4 uppercase tracking-widest">Top Region</p>
                    <h3 className="text-3xl font-bold text-white group-hover:drop-shadow-[0_0_10px_rgba(79,172,254,0.6)] transition-all">
                        Noida, NCR
                    </h3>
                    <div className="mt-4 flex items-center gap-2 text-green-400 text-xs text-white/40">
                        Based on delivery volume
                    </div>
                </div>
            </div>

            {/* Sales Ledger Table */}
            <div className="bg-white/[0.03] backdrop-blur-md rounded-[2.5rem] border border-white/5 shadow-2xl overflow-hidden">
                <div className="p-8 border-b border-white/5 bg-white/5">
                    <h3 className="text-xl font-bold flex items-center gap-3">
                        <span className="text-[#8B5CF6]">⚡</span> Functional Sales Ledger
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-[#0b0212] text-[#8B5CF6] font-mono uppercase tracking-widest text-xs">
                            <tr>
                                <th className="px-8 py-6 font-semibold">Product Sold</th>
                                <th className="px-8 py-6 font-semibold">Unit Price</th>
                                <th className="px-8 py-6 font-semibold">Qty</th>
                                <th className="px-8 py-6 font-semibold">Total Sale</th>
                                <th className="px-8 py-6 font-semibold">Date & Time</th>
                                <th className="px-8 py-6 font-semibold">Customer Details</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {SALES_HISTORY.map((item) => (
                                <tr key={item.id} className="hover:bg-white/[0.02] transition-colors group">
                                    <td className="px-8 py-6">
                                        <p className="font-bold text-white group-hover:text-[#8B5CF6] transition-colors">{item.product}</p>
                                        <p className="text-[10px] text-white/30 font-mono">{item.id}</p>
                                    </td>
                                    <td className="px-8 py-6 font-mono text-white/70">₹{item.unitPrice.toFixed(2)}</td>
                                    <td className="px-8 py-6 font-mono font-bold text-white/90">x {item.qty}</td>
                                    <td className="px-8 py-6 font-mono font-bold text-[#FF007A] drop-shadow-[0_0_5px_rgba(255,0,122,0.4)] text-lg">
                                        ₹{(item.unitPrice * item.qty).toFixed(2)}
                                    </td>
                                    <td className="px-8 py-6 font-mono text-white/50 text-xs">{item.date}</td>
                                    <td className="px-8 py-6">
                                        <p className="font-semibold text-white/90">{item.customer}</p>
                                        <p className="text-[11px] text-white/40">{item.address}</p>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Performance Chart Background Ref (Keeping the chart but making it a secondary view or removing for now as per specific request) */}
            {/* Keeping it simple for the task layout requested */}
        </div >
    )
}
