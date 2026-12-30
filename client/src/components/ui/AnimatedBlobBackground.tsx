import React from 'react';
import { motion } from 'framer-motion';

interface AnimatedBlobBackgroundProps {
  className?: string;
}

export const AnimatedBlobBackground: React.FC<AnimatedBlobBackgroundProps> = ({ className = '' }) => {
  return (
    <div className={`absolute inset-0 pointer-events-none z-0 overflow-hidden select-none ${className}`}>
      {/* Blob 1 - Electric Blue */}
      <motion.div
        animate={{
          x: [0, 80, -40, 0],
          y: [0, -60, 50, 0],
          scale: [1, 1.25, 0.9, 1],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -top-24 -left-20 w-[450px] h-[450px] bg-[#2563EB]/20 rounded-full blur-[110px]"
      />

      {/* Blob 2 - Cyan */}
      <motion.div
        animate={{
          x: [0, -70, 60, 0],
          y: [0, 80, -50, 0],
          scale: [1, 0.95, 1.3, 1],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-1/3 -right-24 w-[480px] h-[480px] bg-[#06B6D4]/18 rounded-full blur-[120px]"
      />

      {/* Blob 3 - Purple */}
      <motion.div
        animate={{
          x: [0, 90, -80, 0],
          y: [0, -70, 60, 0],
          scale: [1, 1.3, 0.85, 1],
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -bottom-28 left-1/4 w-[520px] h-[520px] bg-[#7C3AED]/18 rounded-full blur-[130px]"
      />

      {/* Blob 4 - Deep Blue Center Glow */}
      <motion.div
        animate={{
          scale: [1, 1.15, 0.9, 1],
          opacity: [0.15, 0.25, 0.15],
        }}
        transition={{
          duration: 16,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#2563EB]/15 rounded-full blur-[140px]"
      />

      {/* Blob 5 - Cyan Purple Subtle Accent */}
      <motion.div
        animate={{
          x: [0, -50, 50, 0],
          y: [0, 40, -40, 0],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-10 left-1/2 w-[350px] h-[350px] bg-gradient-to-r from-[#06B6D4]/15 to-[#7C3AED]/15 rounded-full blur-[100px]"
      />
    </div>
  );
};
