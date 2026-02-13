'use client';

import { useGameStore } from '../store/gameStore';
import { BUBBLE_COLORS } from '../types/game';

export function GameUI() {
  const { score, highScore, nextBubble } = useGameStore();
  
  return (
    <div className="w-28 flex flex-col gap-2 h-full">
      {/* 점수 패널 */}
      <div className="bg-white/40 backdrop-blur-md rounded-xl p-3 border border-white/60 shadow-lg">
        <div className="text-blue-900/80 text-xs mb-1 font-bold">현재 점수</div>
        <div className="text-xl font-black text-blue-900">{score.toLocaleString()}</div>
      </div>
      
      {/* 최고 점수 */}
      <div className="bg-white/40 backdrop-blur-md rounded-xl p-3 border border-white/60 shadow-lg">
        <div className="text-blue-900/80 text-xs mb-1 font-bold">최고 점수</div>
        <div className="text-lg font-black text-amber-600">{highScore.toLocaleString()}</div>
      </div>
      
      {/* 다음 버블 */}
      <div className="bg-white/40 backdrop-blur-md rounded-xl p-3 border border-white/60 shadow-lg">
        <div className="text-blue-900/80 text-xs mb-2 font-bold">다음 버블</div>
        <div 
          className="w-10 h-10 rounded-full mx-auto shadow-md border-2 border-white/50 flex items-center justify-center text-white font-bold text-sm"
          style={{ backgroundColor: BUBBLE_COLORS[nextBubble] }}
        >
          {nextBubble}
        </div>
      </div>
    </div>
  );
}
