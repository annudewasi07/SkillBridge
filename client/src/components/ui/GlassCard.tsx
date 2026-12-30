import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

interface GlassCardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
  glowColor?: 'blue' | 'cyan' | 'purple' | 'none';
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  hoverEffect = true,
  glowColor = 'none',
  onClick,
  ...props
}) => {
  const glowStyles = {
    blue: 'hover:shadow-[0_12px_40px_rgba(37,99,235,0.12)] hover:border-blue-300',
    cyan: 'hover:shadow-[0_12px_40px_rgba(59,130,246,0.12)] hover:border-blue-300',
    purple: 'hover:shadow-[0_12px_40px_rgba(37,99,235,0.12)] hover:border-blue-300',
    none: '',
  };

  return (
    <motion.div
      whileHover={hoverEffect ? { y: -5, scale: 1.01 } : undefined}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      onClick={onClick}
      className={`relative bg-white/90 backdrop-blur-xl border border-blue-100/80 rounded-3xl p-6 shadow-sm transition-all text-[#0c1e3d] ${
        hoverEffect ? glowStyles[glowColor] || 'hover:border-blue-200 hover:shadow-md' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
};
