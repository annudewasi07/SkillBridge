import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface ProgressIndicatorProps {
  currentStep: number; // 1 to 6
  totalSteps?: number;
  onStepClick?: (step: number) => void;
}

export const stepsList = [
  'Welcome',
  'Interests',
  'Level',
  'Goal',
  'Roadmap',
  'Login'
];

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  currentStep,
  totalSteps = 6,
  onStepClick,
}) => {
  const percentage = Math.min(Math.max(((currentStep - 1) / (totalSteps - 1)) * 100, 0), 100);

  return (
    <div className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-xl border-b border-blue-100/80 px-4 py-3 shadow-xs">
      <div className="max-w-4xl mx-auto flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs font-semibold text-[#3b5998]">
          <span className="flex items-center gap-1.5 text-[#0c1e3d] font-display uppercase tracking-wider text-[11px]">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
            Step {currentStep} of {totalSteps}: {stepsList[currentStep - 1] || ''}
          </span>
          <span className="text-[#3b5998] font-mono">{Math.round(percentage)}% Completed</span>
        </div>

        {/* Progress Bar Container */}
        <div className="relative w-full h-2 bg-blue-100/60 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded-full shadow-xs"
            initial={{ width: '0%' }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>

        {/* Step Badges Row */}
        <div className="hidden sm:flex items-center justify-between pt-1">
          {stepsList.map((label, idx) => {
            const stepNum = idx + 1;
            const isCompleted = stepNum < currentStep;
            const isActive = stepNum === currentStep;

            return (
              <button
                key={label}
                disabled={!onStepClick || stepNum > currentStep}
                onClick={() => onStepClick && onStepClick(stepNum)}
                className={`flex items-center gap-1.5 text-[11px] font-medium transition-all ${
                  isActive
                    ? 'text-blue-600 font-bold'
                    : isCompleted
                    ? 'text-[#0c1e3d] hover:text-blue-600'
                    : 'text-slate-400'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-mono ${
                    isActive
                      ? 'bg-blue-600 text-white font-bold ring-2 ring-blue-500/30'
                      : isCompleted
                      ? 'bg-[#0c1e3d] text-white'
                      : 'bg-blue-50 text-slate-400 border border-blue-100'
                  }`}
                >
                  {isCompleted ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : stepNum}
                </div>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
