interface SoundwaveAnimationProps {
  isActive: boolean;
  className?: string;
  isError?: boolean;
}

export function SoundwaveAnimation({ isActive, className = '', isError = false }: SoundwaveAnimationProps) {
  const colorClass = isError ? 'bg-red-400' : 'bg-cyan-400';
  
  return (
    <div className={`flex items-center justify-center gap-1 ${className}`}>
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className={`
            w-1 rounded-full ${colorClass}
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
