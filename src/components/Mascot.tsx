import React from 'react';
import { motion } from 'motion/react';
import { Bot, Bird, Sparkles } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface MascotProps {
  mood?: 'happy' | 'neutral' | 'thinking' | 'encouraging';
  className?: string;
  speechBubble?: string;
}

export function Mascot({ mood = 'neutral', className, speechBubble }: MascotProps) {
  return (
    <div className={cn("relative flex flex-col items-center", className)}>
      {speechBubble && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="absolute -top-16 bg-[#EAF6FF] border-2 border-[#D0E8FF] p-3 rounded-2xl shadow-lg kh-font text-sm min-w-[150px] z-10 text-[#2D5A82]"
        >
          {speechBubble}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-[#EAF6FF] border-r-2 border-b-2 border-[#D0E8FF] rotate-45" />
        </motion.div>
      )}
      
      <motion.div
        animate={{
          y: [0, -8, 0],
          rotate: mood === 'happy' ? [0, -5, 5, 0] : 0,
        }}
        transition={{
          repeat: Infinity,
          duration: 3,
          ease: "easeInOut",
        }}
        className={cn(
          "w-20 h-20 bg-brand-primary rounded-3xl flex items-center justify-center border-b-4 border-lime-600 shadow-xl relative",
          mood === 'encouraging' && "bg-brand-secondary border-yellow-500"
        )}
      >
        <Bird className="w-12 h-12 text-brand-dark" />
        
        {/* Eyes */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 flex gap-4">
          <motion.div 
            animate={{ scaleY: [1, 0.1, 1] }} 
            transition={{ repeat: Infinity, duration: 4, times: [0, 0.1, 0.2] }}
            className="w-2 h-2 bg-brand-dark rounded-full" 
          />
          <motion.div 
            animate={{ scaleY: [1, 0.1, 1] }} 
            transition={{ repeat: Infinity, duration: 4, times: [0, 0.1, 0.2] }}
            className="w-2 h-2 bg-brand-dark rounded-full" 
          />
        </div>
        
        {mood === 'happy' && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-2 -right-2"
          >
            <Sparkles className="text-yellow-500 w-6 h-6 fill-yellow-500" />
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
