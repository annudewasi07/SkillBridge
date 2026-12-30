import React from 'react';
import { motion } from 'framer-motion';

interface EmployabilityGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  showStatusBadge?: boolean;
}

export const EmployabilityGauge: React.FC<EmployabilityGaugeProps> = ({
  score,
  size = 180,
  strokeWidth = 14,
  showStatusBadge = true
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let statusText = "Beginner";
  let statusBg = "bg-rose-100 text-rose-700 border-rose-200";
  let gradientColors = ["#F43F5E", "#E11D48"];

  if (score >= 90) {
    statusText = "Excellent";
    statusBg = "bg-emerald-100 text-emerald-700 border-emerald-200";
    gradientColors = ["#10B981", "#059669"];
  } else if (score >= 75) {
    statusText = "Good";
    statusBg = "bg-blue-100 text-blue-700 border-blue-200";
    gradientColors = ["#2563EB", "#1D4ED8"];
  } else if (score >= 60) {
    statusText = "Improving";
    statusBg = "bg-amber-100 text-amber-700 border-amber-200";
    gradientColors = ["#F59E0B", "#D97706"];
  }

  return (
    <div className="flex flex-col items-center justify-center relative select-none">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradientColors[0]} />
              <stop offset="100%" stopColor={gradientColors[1]} />
            </linearGradient>
          </defs>
          
          {/* Background Ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
            fill="transparent"
          />

          {/* Animated Animated Progress Ring */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="url(#gaugeGradient)"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>

        {/* Center Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <motion.span 
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-4xl font-extrabold tracking-tight text-slate-900"
          >
            {score}
          </motion.span>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mt-0.5">
            Score / 100
          </span>
        </div>
      </div>

      {showStatusBadge && (
        <motion.div 
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mt-3 px-3.5 py-1 rounded-full text-xs font-bold border shadow-xs ${statusBg}`}
        >
          {statusText} Readiness
        </motion.div>
      )}
    </div>
  );
};
