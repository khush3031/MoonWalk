import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between font-sans">
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur px-6 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <span className="text-2xl">👨‍🚀</span>
          <span className="text-xl font-bold tracking-wider text-cyan-400 font-mono">MOONWALK</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-16 text-center flex-grow flex flex-col justify-center items-center">
        <h1 className="text-5xl md:text-6xl font-black tracking-tight mb-6 bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-500 bg-clip-text text-transparent">
          Gourmet Rations for Star Travelers.
        </h1>
        <p className="text-slate-400 text-lg md:text-xl max-w-xl mb-10 leading-relaxed">
          Welcome to MoonWalk. Fuel your cosmic voyage with zero-gravity dining. Place your sequence payload order below.
        </p>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full shadow-2xl">
          <h2 className="text-xl font-semibold mb-2">Initiate Launch Protocol</h2>
          <p className="text-slate-400 text-sm mb-6">Ready to fire up the kitchen thrusters?</p>
          <button 
            onClick={() => navigate('/menu')}
            className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-3 px-6 rounded-xl transition duration-200 tracking-wide transform active:scale-95 shadow-lg shadow-cyan-500/20"
          >
            🌌 Browse Sector Menu
          </button>
        </div>
      </main>

      <footer className="text-center py-6 text-xs text-slate-600 border-t border-slate-900">
        © 2026 MoonWalk Galley Control.
      </footer>
    </div>
  );
}
