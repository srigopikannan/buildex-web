import React from 'react';
import { motion } from 'framer-motion';

export const PageTransition: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = ''
}) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -6 }}
    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerGrid: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = ''
}) => (
  <motion.div
    initial="hidden"
    animate="visible"
    variants={{
      hidden: {},
      visible: { transition: { staggerChildren: 0.045 } }
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = ''
}) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 10 },
      visible: { opacity: 1, y: 0, transition: { duration: 0.26, ease: [0.16, 1, 0.3, 1] } }
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actions?: React.ReactNode;
}> = ({ icon, title, description, actions }) => (
  <div className="bg-white border border-[#E8E7ED] rounded-3xl p-10 sm:p-14 text-center max-w-xl mx-auto shadow-[0_10px_30px_-16px_rgba(24,34,56,0.08)] space-y-4">
    <div className="w-14 h-14 rounded-2xl bg-[#F1EFFA] text-[#8B7CF6] flex items-center justify-center mx-auto border border-[#8B7CF6]/20">
      {icon}
    </div>
    <div className="space-y-1.5">
      <h3 className="font-display text-2xl font-bold text-[#182238]">{title}</h3>
      <p className="text-xs sm:text-sm text-[#657087] max-w-md mx-auto leading-relaxed">{description}</p>
    </div>
    {actions && <div className="pt-2 flex flex-wrap items-center justify-center gap-3">{actions}</div>}
  </div>
);
