import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Play, Pause, RotateCcw, Coffee, Focus, Bell, BarChart2 } from 'lucide-react';

const FOCUS_TIME = 25 * 60;
const BREAK_TIME = 5 * 60;

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

function App() {
  const [timeLeft, setTimeLeft] = useState(FOCUS_TIME);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState('focus'); // 'focus' | 'break'
  
  // Stats tracking
  const [stats, setStats] = useState(() => {
    const saved = localStorage.getItem('pomodoro_stats');
    if (saved) return JSON.parse(saved);
    // Initial sample data if empty
    return {
      '월': 45, '화': 30, '수': 60, '목': 25, '금': 50, '토': 0, '일': 0
    };
  });

  const playSound = useCallback(() => {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.1);
    gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.5);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.5);
  }, []);

  useEffect(() => {
    localStorage.setItem('pomodoro_stats', JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
        
        // Track focus time (every 60 seconds)
        if (mode === 'focus' && timeLeft % 60 === 0 && timeLeft !== FOCUS_TIME) {
          const today = DAYS[new Date().getDay()];
          setStats(prev => ({
            ...prev,
            [today]: (prev[today] || 0) + 1
          }));
        }
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      playSound();
      
      // Add final minute when session finishes
      if (mode === 'focus') {
        const today = DAYS[new Date().getDay()];
        setStats(prev => ({
          ...prev,
          [today]: (prev[today] || 0) + 1
        }));
        setMode('break');
        setTimeLeft(BREAK_TIME);
      } else {
        setMode('focus');
        setTimeLeft(FOCUS_TIME);
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, mode, playSound]);

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = () => {
    setIsActive(false);
    if (mode === 'focus') {
      setTimeLeft(FOCUS_TIME);
    } else {
      setTimeLeft(BREAK_TIME);
    }
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setIsActive(false);
    setTimeLeft(newMode === 'focus' ? FOCUS_TIME : BREAK_TIME);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progress = mode === 'focus' 
    ? (timeLeft / FOCUS_TIME) * 100 
    : (timeLeft / BREAK_TIME) * 100;

  const activeColor = mode === 'focus' ? 'text-[#FF7E9F]' : 'text-[#5CC8FF]';
  const activeBg = mode === 'focus' ? 'bg-[#FF7E9F]' : 'bg-[#5CC8FF]';

  // Stats Visualization Logic
  const maxTime = Math.max(...Object.values(stats), 60); // min 60 for scale
  const sortedDays = ['월', '화', '수', '목', '금', '토', '일'];

  return (
    <div className="min-h-screen bg-[#121212] flex items-center justify-center p-4 font-['Outfit'] overflow-y-auto">
      <div className="max-w-md w-full bg-[#1E1E1E] rounded-[3rem] p-8 shadow-2xl border border-white/5 relative overflow-hidden my-8">
        {/* Background blobs for cuteness */}
        <div className={`absolute -top-20 -right-20 w-40 h-40 rounded-full blur-[80px] opacity-20 ${activeBg}`}></div>
        <div className={`absolute -bottom-20 -left-20 w-40 h-40 rounded-full blur-[80px] opacity-20 ${activeBg}`}></div>

        {/* Header */}
        <div className="flex items-center justify-between mb-8 relative z-10">
          <h1 className="text-xl font-bold text-white/90">Cute Pomodoro</h1>
          <div className="flex gap-2">
            <div className={`w-3 h-3 rounded-full ${activeBg} animate-pulse`}></div>
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="flex bg-[#2A2A2A] p-2 rounded-full mb-10 relative z-10">
          <button
            onClick={() => switchMode('focus')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-full transition-all duration-300 ${
              mode === 'focus' ? 'bg-[#2E2E2E] text-[#FF7E9F] shadow-lg' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Focus size={18} />
            <span className="font-semibold text-sm">Focus</span>
          </button>
          <button
            onClick={() => switchMode('break')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-full transition-all duration-300 ${
              mode === 'break' ? 'bg-[#2E2E2E] text-[#5CC8FF] shadow-lg' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Coffee size={18} />
            <span className="font-semibold text-sm">Break</span>
          </button>
        </div>

        {/* Timer Display */}
        <div className="relative flex items-center justify-center mb-10">
          <svg className="w-56 h-56 transform -rotate-90">
            <circle
              cx="112"
              cy="112"
              r="104"
              stroke="currentColor"
              strokeWidth="8"
              fill="transparent"
              className="text-white/5"
            />
            <circle
              cx="112"
              cy="112"
              r="104"
              stroke="currentColor"
              strokeWidth="8"
              fill="transparent"
              strokeDasharray={653}
              strokeDashoffset={653 * (1 - progress / 100)}
              strokeLinecap="round"
              className={`${activeColor} transition-all duration-500`}
            />
          </svg>
          
          <div className="absolute flex flex-col items-center">
            <span className={`text-5xl font-extrabold tracking-tighter ${activeColor}`}>
              {formatTime(timeLeft)}
            </span>
            <span className="text-gray-500 uppercase tracking-widest text-[10px] mt-2 font-bold">
              {mode} session
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-6 relative z-10 mb-12">
          <button
            onClick={resetTimer}
            className="p-3 rounded-full bg-[#2A2A2A] text-gray-400 hover:text-white hover:scale-110 transition-all active:scale-95"
          >
            <RotateCcw size={24} />
          </button>
          
          <button
            onClick={toggleTimer}
            className={`p-5 rounded-full ${activeBg} text-white shadow-xl hover:scale-110 transition-all active:scale-95 flex items-center justify-center`}
          >
            {isActive ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
          </button>

          <div className="w-[48px]"></div>
        </div>

        {/* Stats Visualization */}
        <div className="relative z-10 bg-[#2A2A2A]/50 rounded-[2rem] p-6 border border-white/5">
          <div className="flex items-center gap-2 mb-6">
            <BarChart2 size={18} className="text-[#FF7E9F]" />
            <h2 className="text-sm font-bold text-gray-300">Weekly Focus</h2>
          </div>
          
          <div className="flex items-end justify-between h-32 gap-2">
            {sortedDays.map((day) => (
              <div key={day} className="flex flex-col items-center flex-1 gap-2 group">
                <div className="relative w-full flex items-end justify-center h-24">
                  {/* Tooltip */}
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#3A3A3A] text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    {stats[day] || 0} min
                  </div>
                  {/* Bar */}
                  <div 
                    className={`w-full max-w-[12px] rounded-full transition-all duration-700 ${
                      day === DAYS[new Date().getDay()] ? 'bg-[#FF7E9F]' : 'bg-gray-700 group-hover:bg-gray-600'
                    }`}
                    style={{ height: `${((stats[day] || 0) / maxTime) * 100}%` }}
                  ></div>
                </div>
                <span className={`text-[10px] font-bold ${
                  day === DAYS[new Date().getDay()] ? 'text-[#FF7E9F]' : 'text-gray-500'
                }`}>
                  {day}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-gray-600 text-[10px] font-medium flex items-center justify-center gap-1">
            Made with <span className="text-[#FF7E9F]">❤</span> by 코다리
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;
