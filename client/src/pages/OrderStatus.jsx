import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useOrderStatus from '../hooks/useOrderStatus';

export default function OrderStatus() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const {
    order,
    remainingSeconds,
    loading,
    error,
    isReady,
    progress,
    formatTime
  } = useOrderStatus(orderId);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-bounce">🛸</div>
          <p className="text-cyan-400 font-mono text-lg animate-pulse">
            Tracking your order across the galaxy...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="text-center max-w-md">
          <div className="text-5xl mb-4">⚠️</div>
          <p className="text-red-400 font-mono text-lg mb-6">{error}</p>
          <button
            onClick={() => navigate('/menu')}
            className="bg-cyan-500/10 hover:bg-cyan-500 text-cyan-400 hover:text-slate-950 font-bold px-6 py-2.5 rounded-lg border border-cyan-500/20 transition duration-200"
          >
            ← Back to Menu
          </button>
        </div>
      </div>
    );
  }

  const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/menu')}
            className="text-slate-400 hover:text-cyan-400 text-sm flex items-center space-x-1 transition duration-150"
          >
            <span>←</span> <span className="font-mono">Menu</span>
          </button>
          <span className="text-xl font-bold tracking-wider text-cyan-400 font-mono hidden sm:inline">
            | ORDER TRACKING
          </span>
        </div>
        <span className="text-slate-500 font-mono text-sm">
          Order #{orderId}
        </span>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex items-center justify-center px-6 py-12">
        <div className="max-w-lg w-full">
          {/* Timer Card */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-8 text-center mb-6">
            {/* Status Icon */}
            <div className={`text-6xl mb-4 ${isReady ? '' : 'animate-pulse'}`}>
              {isReady ? '✅' : '🍳'}
            </div>

            {/* Status Text */}
            <h1 className={`text-2xl font-bold tracking-wide mb-2 ${
              isReady ? 'text-emerald-400' : 'text-white'
            }`}>
              {isReady ? 'Order Ready!' : 'Preparing Your Order'}
            </h1>

            <p className="text-slate-400 text-sm mb-8">
              {isReady
                ? 'Your galactic feast is ready for pickup! 🎉'
                : 'Your meal is being prepared by our stellar chefs...'}
            </p>

            {/* Countdown Display */}
            <div className={`font-mono text-7xl font-black tracking-widest mb-6 ${
              isReady
                ? 'text-emerald-400'
                : remainingSeconds < 60
                  ? 'text-amber-400 animate-pulse'
                  : 'text-cyan-400'
            }`}>
              {formatTime(remainingSeconds)}
            </div>

            <p className="text-slate-500 text-xs font-mono mb-6">
              {isReady ? 'COMPLETED' : 'MINUTES : SECONDS REMAINING'}
            </p>

            {/* Progress Bar */}
            <div className="w-full bg-slate-800 rounded-full h-2.5 mb-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-linear ${
                  isReady
                    ? 'bg-emerald-500'
                    : 'bg-gradient-to-r from-cyan-500 to-cyan-400'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-slate-600 text-xs font-mono">
              {Math.round(progress)}% complete
            </p>
          </div>

          {/* Order Details Card */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white tracking-wide mb-4 flex items-center space-x-2">
              <span>📋</span>
              <span>Order Details</span>
            </h2>

            {/* Items */}
            <div className="space-y-3 mb-4">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center bg-slate-800/50 rounded-lg px-4 py-3"
                >
                  <div>
                    <p className="text-white text-sm font-semibold">{item.name}</p>
                    <p className="text-slate-500 text-xs">Qty: {item.quantity}</p>
                  </div>
                  <span className="text-emerald-400 font-mono font-bold text-sm">
                    ${parseFloat(item.price).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Divider */}
            <div className="border-t border-slate-800 my-4" />

            {/* Total */}
            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-sm font-semibold">Total</span>
              <span className="text-emerald-400 font-mono font-black text-xl">
                ${parseFloat(order.total_price).toFixed(2)}
              </span>
            </div>

            {/* Status Badge */}
            <div className="mt-4 flex justify-between items-center">
              <span className="text-slate-400 text-sm">Status</span>
              <span className={`text-xs font-bold px-3 py-1 rounded-full border ${
                isReady
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              }`}>
                {isReady ? '✓ Ready' : '⏳ ' + (order.status || 'Pending')}
              </span>
            </div>
          </div>

          {/* Back Button */}
          <div className="text-center mt-6">
            <button
              onClick={() => navigate('/menu')}
              className="bg-cyan-500/10 hover:bg-cyan-500 text-cyan-400 hover:text-slate-950 font-bold px-6 py-2.5 rounded-lg border border-cyan-500/20 transition duration-200 text-sm"
            >
              ← Order More
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
