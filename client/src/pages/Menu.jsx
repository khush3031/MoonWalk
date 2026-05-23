import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useMenu from '../hooks/useMenu';
import MultiSelect from '../component/common/MultiSelect';
import { commonApi } from '../apiClient';
import { ENDPOINTS } from '../api';

export default function Menu() {
    const categoryList = [
        "Beverages",
        "Desserts",
        "Mains",
        "Starters"
    ];
  const navigate = useNavigate();
 const { 
    menuItems, 
    loading, 
    sortBy, 
    order,
    category, 
    setSortBy, 
    setOrder ,
    setCategory
  } = useMenu('id', 'ASC');
  const [buyingItemId, setBuyingItemId] = useState(null);
  const [activeOrderMap, setActiveOrderMap] = useState(new Map());

  // Check if user has active pending orders on mount
  useEffect(() => {
    const checkActiveOrders = async () => {
      try {
        const response = await commonApi({ action: ENDPOINTS.getActiveOrder });
        if (response?.status === 'success' && Array.isArray(response.data) && response.data.length > 0) {
          const map = new Map();
          response.data.forEach(({ order }) => {
            map.set(order.menuid, order.id);
          });
          setActiveOrderMap(map);
        } else {
          setActiveOrderMap(new Map());
        }
      } catch (error) {
        console.error('Error checking active orders:', error);
      }
    };
    checkActiveOrders();
  }, []);

  const handleBuyNow = async (item) => {
    setBuyingItemId(item.id);
    try {
      const response = await commonApi({
        action: ENDPOINTS.createOrder,
        payload: {
          items: [{ id: item.id, name: item.name, price: item.price, quantity: 1 }],
          menuId: item.id,
          total_price: parseFloat(item.price)
        }
      });

      if (response?.status === 'success') {
        const orderId = response.data.order.id;
        navigate(`/order-status/${orderId}`);
      } else {
        alert('Failed to place order. Please try again.');
      }
    } catch (error) {
      console.error('Error placing order:', error);
      alert('Failed to place order. Please try again.');
    } finally {
      setBuyingItemId(null);
    }
  };

  console.log("category : ", category)
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => navigate('/')} 
            className="text-slate-400 hover:text-cyan-400 text-sm flex items-center space-x-1 transition duration-150"
          >
            <span>←</span> <span className="font-mono">Home</span>
          </button>
          <span className="text-xl font-bold tracking-wider text-cyan-400 font-mono hidden sm:inline">| GALLEY MENU</span>
        </div>

        <div className="flex items-center space-x-3">
            <MultiSelect
                value={category}
                onChange={setCategory}
                options={categoryList}
            />
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-800 text-sm text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700 outline-none focus:border-cyan-500"
            >
              <option value="id">Default Grid</option>
              <option value="name">Sort by Item Name</option>
              <option value="price">Sort by Ration Price</option>
            </select>

            <select 
              value={order} 
              onChange={(e) => setOrder(e.target.value)}
              className="bg-slate-800 text-sm text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700 outline-none focus:border-cyan-500"
            >
              <option value="ASC">Ascending (Low-High)</option>
              <option value="DESC">Descending (High-Low)</option>
            </select>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 flex-grow w-full">
        {loading ? (
          <div className="text-center py-24 text-cyan-400 font-mono text-lg animate-pulse">
            🛸 Scanning stellar menu coordinates...
          </div>
        ) : menuItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {menuItems.map((item) => (
              <div key={item.id} className="bg-slate-900 border border-slate-800/80 rounded-2xl overflow-hidden hover:border-slate-700 transition duration-300 flex flex-col justify-between group">
                <div>
                  <div className="relative h-44 w-full bg-slate-800 overflow-hidden">
                    <img src={item.image_url} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500 opacity-80" />
                    <span className="absolute top-3 right-3 bg-slate-950/80 backdrop-blur text-cyan-400 text-xs font-mono font-bold px-2.5 py-1 rounded-md border border-slate-800">
                      {item.category}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-bold text-white tracking-wide mb-1.5">{item.name}</h3>
                    <p className="text-slate-400 text-xs leading-relaxed line-clamp-2">{item.description}</p>
                  </div>
                </div>
                <div className="p-5 pt-0 flex justify-between items-center border-t border-slate-800/40 mt-4">
                  <span className="text-xl font-mono font-black text-emerald-400">${parseFloat(item.price).toFixed(2)}</span>
                  {activeOrderMap.has(item.id) ? (
                    <button 
                      onClick={() => navigate(`/order-status/${activeOrderMap.get(item.id)}`)}
                      className="bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg border border-amber-500/20 transition duration-200"
                    >
                      ⏳ Check Order Status
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleBuyNow(item)}
                      disabled={buyingItemId === item.id}
                      className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition duration-200 ${
                        buyingItemId === item.id
                          ? 'bg-slate-700 text-slate-400 border-slate-600 cursor-wait'
                          : 'bg-cyan-500/10 hover:bg-cyan-500 text-cyan-400 hover:text-slate-950 border-cyan-500/20'
                      }`}
                    >
                      {buyingItemId === item.id ? '🚀 Ordering...' : 'Buy Now'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 max-w-md mx-auto flex flex-col items-center">
            <img 
              src="/NoFoodAvail.png" 
              alt="No dishes available" 
              className="w-74 h-74 mb-6 animate-pulse opacity-80"
            />
            {/* <h2 className="text-2xl font-bold tracking-wide text-slate-300 mb-2">No Dish Available</h2>
            <p className="text-slate-500 text-sm leading-relaxed">No Dish available at the resturant right now.</p> */}
          </div>
        )}
      </main>
    </div>
  );
}
