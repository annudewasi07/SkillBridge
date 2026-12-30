import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface OptionCardProps {
  id: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: string;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export const OptionCard: React.FC<OptionCardProps> = ({
  id,
  title,
  description,
  icon,
  badge,
  isSelected,
  onSelect,
}) => {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.015 }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.2 }}
      onClick={() => onSelect(id)}
      className={`relative cursor-pointer rounded-3xl p-5 sm:p-6 transition-all border ${
        isSelected
          ? 'bg-blue-50/90 border-blue-500 shadow-[0_10px_30px_-5px_rgba(37,99,235,0.15)] ring-2 ring-blue-500/20'
          : 'bg-white backdrop-blur-xl border-blue-100/80 shadow-xs hover:border-blue-200 hover:bg-blue-50/40'
      }`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {icon && (
            <div
              className={`p-3 rounded-2xl transition-all ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-blue-50 text-[#0c1e3d] border border-blue-100'
              }`}
            >
              {icon}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-semibold text-base sm:text-lg text-[#0c1e3d]">{title}</h3>
              {badge && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                  {badge}
                </span>
              )}
            </div>
            {description && <p className="text-xs sm:text-sm text-[#3b5998] mt-1">{description}</p>}
          </div>
        </div>

        {/* Radio Indicator */}
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
            isSelected
              ? 'bg-[#0c1e3d] text-white shadow-sm'
              : 'border-2 border-blue-200 text-transparent'
          }`}
        >
          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
        </div>
      </div>
    </motion.div>
  );
};
