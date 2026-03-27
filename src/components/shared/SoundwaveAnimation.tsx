import React from 'react';

interface SoundwaveAnimationProps {
  isActive: boolean;
  className?: string;
}

export function SoundwaveAnimation({ isActive, className = '' }: SoundwaveAnimationProps) {
  return (
    <div className={`flex items-center justify-center gap-1 ${className}`}>
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className={`
            w-1 bg-cyan-400 rounded-full
            ${isActive ? 'animate-pulse' : ''}
          `}
          style={{
            height: isActive ? `${20 + Math.sin(Date.now() / 200 + i) * 30}px` : '8px',
            animationDelay: `${i * 100}ms`,
          }}
        />
      ))}
    </div>
  );
}
