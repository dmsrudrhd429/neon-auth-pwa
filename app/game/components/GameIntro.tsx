'use client';

import { useState } from 'react';

interface GameIntroProps {
  onStart: () => void;
}

export function GameIntro({ onStart }: GameIntroProps) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col">
      {/* 배경 - 바다/수중 테마 */}
      <div className="absolute inset-0 bg-gradient-to-b from-cyan-300 via-cyan-400 to-blue-500" />
      
      {/* 물결 효과 */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-white/20 to-transparent" />
      </div>
      
      {/* 상단 HUD */}
      <div className="relative flex justify-between items-center p-4 pt-8">
        {/* 레벨 */}
        <div className="flex items-center gap-2 bg-white/80 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg">
          <span className="text-blue-600 font-bold text-sm">Level 1</span>
        </div>
        
        {/* 코인과 별 */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 bg-white/80 backdrop-blur-sm rounded-full px-3 py-2 shadow-lg">
            <span className="text-yellow-500">🪙</span>
            <span className="text-slate-700 font-bold text-sm">1500</span>
          </div>
          <div className="flex items-center gap-1 bg-white/80 backdrop-blur-sm rounded-full px-3 py-2 shadow-lg">
            <span className="text-yellow-400">⭐</span>
            <span className="text-slate-700 font-bold text-sm">30</span>
          </div>
        </div>
      </div>
      
      {/* 메인 콘텐츠 */}
      <div className="relative flex-1 flex flex-col items-center justify-center px-4">
        {/* 타이틀 - 버블보다 위쪽에 위치 */}
        <div className="text-center mb-16 relative" style={{ zIndex: 100 }}>
          <h1 
            className="tracking-wider leading-none"
            style={{
              fontSize: '60px',
              fontWeight: '800',
              fontFamily: 'var(--font-fredoka), "Comic Sans MS", sans-serif',
              color: 'white',
              letterSpacing: '0.08em',
              textShadow: '0 4px 0 #1d4ed8, 0 6px 0 #1e40af, 0 8px 15px rgba(0,0,0,0.3)',
              WebkitTextStroke: '2px #2563eb'
            }}
          >
            MERGE
          </h1>
          <h2 
            className="tracking-wider"
            style={{
              fontSize: '60px',
              fontWeight: '800',
              fontFamily: 'var(--font-fredoka), "Comic Sans MS", sans-serif',
              color: 'white',
              letterSpacing: '0.08em',
              marginTop: '-8px',
              textShadow: '0 4px 0 #1d4ed8, 0 6px 0 #1e40af, 0 8px 15px rgba(0,0,0,0.3)',
              WebkitTextStroke: '2px #2563eb'
            }}
          >
            BUBBLE
          </h2>
        </div>
        
        {/* 버블 캐릭터들 */}
        <div className="relative flex items-center justify-center gap-4 mb-12">
          <div 
            className="w-16 h-16 rounded-full bg-white/30 backdrop-blur-sm border-2 border-white/60 shadow-lg flex items-center justify-center text-3xl animate-bounce"
            style={{ animationDelay: '0ms', animationDuration: '2s' }}
          >
            🐠
          </div>
          
          <div 
            className="w-24 h-24 rounded-full bg-white/30 backdrop-blur-sm border-2 border-white/60 shadow-lg flex items-center justify-center text-5xl animate-bounce"
            style={{ animationDelay: '200ms', animationDuration: '2s' }}
          >
            🦀
          </div>
          
          <div 
            className="w-16 h-16 rounded-full bg-white/30 backdrop-blur-sm border-2 border-white/60 shadow-lg flex items-center justify-center text-3xl animate-bounce"
            style={{ animationDelay: '400ms', animationDuration: '2s' }}
          >
            🐟
          </div>
          
          <div 
            className="absolute -top-8 -left-8 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm border border-white/40 flex items-center justify-center text-2xl animate-bounce"
            style={{ animationDelay: '100ms', animationDuration: '2.5s' }}
          >
            🐡
          </div>
          
          <div 
            className="absolute -top-6 -right-6 w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm border border-white/40 flex items-center justify-center text-2xl animate-bounce"
            style={{ animationDelay: '300ms', animationDuration: '2.3s' }}
          >
            🦑
          </div>
        </div>
        
        {/* START GAME 버튼 - 모던한 디자인 (절반 크기) */}
        <button
          onClick={onStart}
          style={{
            padding: '10px 32px',
            backgroundColor: 'white',
            borderRadius: '9999px',
            color: '#2563eb',
            fontWeight: 'bold',
            fontSize: '14px',
            boxShadow: '0 6px 20px -6px rgba(255,255,255,0.5)',
            border: '2px solid #60a5fa',
            cursor: 'pointer'
          }}
        >
          START GAME
        </button>
      </div>
      
      {/* 하단 메뉴 */}
      <div className="relative flex justify-between items-center p-6 pb-8">
        <button className="flex flex-col items-center gap-1 text-white/80 hover:text-white transition-colors">
          <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-2xl shadow-lg">
            🛒
          </div>
          <span className="text-xs font-medium">Shop</span>
        </button>
        
        <button className="flex flex-col items-center gap-1 text-white/80 hover:text-white transition-colors">
          <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-2xl shadow-lg">
            ⚙️
          </div>
          <span className="text-xs font-medium">Settings</span>
        </button>
      </div>
    </div>
  );
}
