import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface InterestCardProps {
  id: string;
  title: string;
  icon: string | React.ReactNode;
  description?: string;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

export const InterestCard: React.FC<InterestCardProps> = ({
  id,
  title,
  icon,
  description,
  isSelected,
  onToggle,
}) => {
  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      onClick={() => onToggle(id)}
      className={`relative cursor-pointer rounded-3xl p-5 sm:p-6 transition-all border ${
        isSelected
          ? 'bg-blue-50/90 border-blue-500 shadow-[0_10px_30px_-5px_rgba(37,99,235,0.15)] ring-2 ring-blue-500/20'
          : 'bg-white backdrop-blur-xl border-blue-100/80 shadow-xs hover:border-blue-200 hover:bg-blue-50/40'
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-all ${
              isSelected
                ? 'bg-[#0c1e3d] text-white shadow-md ring-4 ring-blue-500/10'
                : 'bg-blue-50 text-[#0c1e3d] border border-blue-100'
            }`}
          >
            <span className={typeof icon === 'string' ? 'interest-icon-3d' : 'flex items-center justify-center'}>
              {icon}
            </span>
          </div>
          <div>
            <h3 className="font-display font-semibold text-lg text-[#0c1e3d]">{title}</h3>
            {description && <p className="text-xs text-[#3b5998] mt-0.5">{description}</p>}
          </div>
        </div>

        {/* Animated Check Indicator */}
        <motion.div
          initial={false}
          animate={{ scale: isSelected ? 1 : 0.8, opacity: isSelected ? 1 : 0.4 }}
          className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
            isSelected
              ? 'bg-blue-600 text-white shadow-sm'
              : 'border border-blue-200 text-transparent'
          }`}
        >
          <Check className="w-4 h-4 stroke-[3]" />
        </motion.div>
      </div>
    </motion.div>
  );
};
