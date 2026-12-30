import React from 'react';

export const InteractiveCharacters: React.FC = () => {
  return (
    <div className="relative w-full h-full min-h-[460px] flex flex-col items-center justify-between p-6 overflow-hidden select-none bg-gradient-to-b from-[#e0f2fe]/50 via-[#f0f9ff] to-[#dbeafe]/70 rounded-3xl">
      
      {/* Top Header Text */}
      <div className="relative z-10 text-center mt-2 space-y-1.5">
        <span className="inline-block px-3.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-blue-600/10 text-blue-700 border border-blue-200">
          SKILLBRIDGE AI
        </span>
        <h2 className="text-2xl font-extrabold text-[#0c1e3d] tracking-tight">
          Welcome to SkillBridge
        </h2>
        <p className="text-xs text-blue-800/80 font-medium max-w-xs mx-auto leading-relaxed">
          Your personal AI employability operating system is ready for you.
        </p>
      </div>

      {/* Clean Static Blue Fox Character Image (No animations, no tracking overlays) */}
      <div className="relative z-10 w-full max-w-[300px] h-[280px] flex items-center justify-center my-4">
        <img
          src="/blue_fox.png"
          alt="SkillBridge Blue Fox Mascot"
          className="w-full h-full object-contain drop-shadow-xl"
        />
      </div>

      {/* Footer spacing container (Bottom hint text removed as requested) */}
      <div className="relative z-10 pb-2 text-xs font-semibold text-[#0c1e3d]/60">
        SkillBridge AI Operating System
      </div>

    </div>
  );
};
