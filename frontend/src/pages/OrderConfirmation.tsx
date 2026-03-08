import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder';
const supabase = createClient(supabaseUrl, supabaseKey);


interface SelectedItem {
    id: string;
    name: string;
    price: number;
    icon?: string;
    category?: string;
    quantity: number;
    store_name?: string;
}


export default function OrderConfirmation() {
    const location = useLocation();
    const navigate = useNavigate();
    const [orderStatus, setOrderStatus] = useState<'idle' | 'confirming' | 'success'>('idle');

    // Retrieve state from navigation
    const { items, totalAmount, deliveryAddress } = location.state as { 
        items: SelectedItem[], 
        totalAmount: number,
        deliveryAddress: string 
    } || { items: [], totalAmount: 0, deliveryAddress: 'Tech Tower, Noida' };

    useEffect(() => {
        // Redirect back if no items were passed (e.g. direct URL access)
        if (!items || items.length === 0) {
            navigate('/customer');
        }
    }, [items, navigate]);

    const handleConfirmOrder = async () => {
        setOrderStatus('confirming');

        try {
            const customerName = localStorage.getItem('hl_display_name') || 'Lead Developer';
            
            // For the demo, we assume all items in one cart belong to the same store
            // or we just pick the first store name as the primary identifier for the order card
            const primaryStoreName = items[0]?.store_name || 'Unknown Store';


            await supabase
                .from('orders')
                .insert([{
                    customer_name: customerName,
                    store_name: primaryStoreName,
                    total_amount: totalAmount,
                    delivery_address: deliveryAddress || 'Sector 12, Noida',
                    status: 'pending',
                    items: items.map(item => ({
                        name: item.name,
                        quantity: item.quantity,
                        price: item.price
                    }))
                }]);

            setOrderStatus('success');
            setTimeout(() => {
                navigate('/customer');
            }, 4000);
        } catch (err) {
            console.error("Order failed:", err);
            setOrderStatus('success'); // Fallback purely for demo continuity if server is down
            setTimeout(() => {
                navigate('/customer');
            }, 3000);
        }
    };


    if (items.length === 0) return null;

    return (
        <div className="min-h-screen bg-[#0b0212] flex items-center justify-center text-white font-sans overflow-hidden py-12 px-4 relative">
            {/* Ambient Background Glows */}
            <div className="absolute top-[10%] left-[20%] w-[30%] h-[30%] bg-[#ff0844]/10 blur-[100px] rounded-full pointer-events-none"></div>
            <div className="absolute bottom-[10%] right-[20%] w-[30%] h-[30%] bg-[#4facfe]/10 blur-[100px] rounded-full pointer-events-none"></div>

            <div className="w-full max-w-2xl bg-white/[0.03] backdrop-blur-2xl border border-white/10 p-8 md:p-12 rounded-[3rem] shadow-2xl relative z-10 flex flex-col items-center">
                
                <div className="mb-8">
                    <Logo size="md" />
                </div>

                {orderStatus === 'success' ? (
                    <div className="flex flex-col items-center text-center animate-in zoom-in duration-500 py-12">
                        <div className="w-24 h-24 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center text-5xl mb-6 shadow-[0_0_50px_rgba(34,197,94,0.3)]">
                            <span className="animate-pulse">✓</span>
                        </div>
                        <h2 className="text-3xl font-black italic tracking-tighter mb-2">ORDER CONFIRMED!</h2>
                        <p className="text-white/50 font-mono text-sm uppercase tracking-widest mb-8">Dispatching to delivery partners...</p>
                        
                        {/* Mock loader */}
                        <div className="w-48 h-1 bg-white/10 rounded-full overflow-hidden">
                            <div className="w-full h-full bg-gradient-to-r from-green-400 to-emerald-600 animate-[progress_3s_ease-in-out_infinite]"></div>
                        </div>
                    </div>
                ) : (
                    <div className="w-full animate-in slide-in-from-bottom flex flex-col h-full duration-500">
                        <div className="text-center mb-10">
                            <h2 className="text-4xl font-black italic tracking-tighter mb-2">ORDER SUMMARY</h2>
                            <p className="text-white/40 font-mono text-xs uppercase tracking-widest">Review your essentials before final dispatch</p>
                        </div>

                        {/* Receipt Details Container */}
                        <div className="bg-black/40 rounded-3xl border border-white/5 p-6 mb-8 w-full max-h-[40vh] overflow-y-auto">
                            <div className="flex flex-col gap-4">
                                {items.map((item, idx) => (
                                    <div key={idx} className="flex items-center justify-between pb-4 border-b border-white/5 last:border-0 last:pb-0">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-2xl shrink-0 shadow-inner">
                                                {item.icon}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-sm text-white">{item.name}</h4>
                                                <p className="text-[#ff0844] font-black text-xs">₹{item.price}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-white/50 text-xs font-bold uppercase tracking-widest mb-1">Qty</p>
                                            <p className="font-black text-white">x{item.quantity}</p>
                                        </div>
                                        <div className="text-right min-w-[70px]">
                                            <p className="text-white/50 text-xs font-bold uppercase tracking-widest mb-1">Total</p>
                                            <p className="font-black text-emerald-400">₹{item.price * item.quantity}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Total Information */}
                        <div className="flex justify-between items-center bg-gradient-to-r from-[#FF007A]/10 to-transparent p-6 rounded-3xl border border-[#FF007A]/20 mb-10 w-full">
                            <div>
                                <h3 className="text-white/60 font-mono text-xs uppercase tracking-widest mb-1">Grand Total</h3>
                                <p className="text-4xl font-black text-white tracking-tighter italic">₹{totalAmount}</p>
                            </div>
                            <div className="text-right flex flex-col items-end">
                                <p className="text-xs font-bold text-[#ff0844] uppercase tracking-widest mb-1 inline-flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-[#ff0844] animate-pulse"></span>
                                    10m Delivery
                                </p>
                                <p className="text-white text-xs font-medium max-w-[150px] truncate">{deliveryAddress}</p>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-4 w-full">
                            <button
                                onClick={() => navigate(-1)}
                                className="flex-1 py-5 rounded-2xl font-bold text-xs tracking-[0.2em] uppercase text-white/50 bg-white/5 hover:bg-white/10 hover:text-white transition-all border border-white/5"
                                disabled={orderStatus === 'confirming'}
                            >
                                Back to Cart
                            </button>
                            <button
                                onClick={handleConfirmOrder}
                                disabled={orderStatus === 'confirming'}
                                className={`flex-[2] py-5 rounded-2xl font-black text-xs tracking-[0.2em] uppercase text-white bg-gradient-to-r from-[#FF007A] to-[#8B5CF6] hover:opacity-90 transition-all shadow-[0_0_30px_rgba(255,0,122,0.4)] ${orderStatus === 'confirming' ? 'opacity-50 cursor-not-allowed scale-[0.98]' : 'hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(255,0,122,0.6)]'}`}
                            >
                                {orderStatus === 'confirming' ? 'CONNECTING...' : 'CONFIRM ORDER 👉'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
