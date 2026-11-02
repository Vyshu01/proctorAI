import { AlertTriangle, Shield } from "lucide-react";
import { useEffect, useState } from "react";

interface ViolationStatusBoxProps {
  currentViolations: number;
  maxViolations: number;
}

const ViolationStatusBox = ({ currentViolations, maxViolations }: ViolationStatusBoxProps) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [prevViolations, setPrevViolations] = useState(currentViolations);
  
  const isWarning = currentViolations >= maxViolations - 1;
  const isDanger = currentViolations >= maxViolations;
  
  // Trigger animation when violations change
  useEffect(() => {
    if (currentViolations !== prevViolations && currentViolations > 0) {
      setIsAnimating(true);
      const timer = setTimeout(() => setIsAnimating(false), 600);
      setPrevViolations(currentViolations);
      return () => clearTimeout(timer);
    }
    setPrevViolations(currentViolations);
  }, [currentViolations, prevViolations]);

  const getBgColor = () => {
    if (isDanger) return "bg-destructive/20 border-destructive/50";
    if (isWarning) return "bg-amber-500/20 border-amber-500/50";
    return "bg-proctor-green-light border-proctor-green/40";
  };

  const getTextColor = () => {
    if (isDanger) return "text-destructive";
    if (isWarning) return "text-amber-600 dark:text-amber-400";
    return "text-proctor-green";
  };

  const getIcon = () => {
    if (currentViolations > 0) {
      return (
        <AlertTriangle 
          className={`w-5 h-5 ${getTextColor()} transition-transform duration-300 ${
            isAnimating ? 'animate-wiggle' : ''
          } ${isWarning ? 'animate-bounce-soft' : ''}`} 
        />
      );
    }
    return <Shield className="w-5 h-5 text-proctor-green animate-pulse" />;
  };

  return (
    <div 
      className={`
        rounded-xl border-2 p-4 transition-all duration-500 ease-out
        ${getBgColor()}
        ${isAnimating ? 'animate-shake' : ''}
        ${isDanger ? 'animate-pulse-warning' : ''}
        opacity-0 animate-scale-in
      `}
      style={{ animationDelay: '0.3s' }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg transition-all duration-300 ${
            currentViolations > 0 
              ? isDanger 
                ? 'bg-destructive/30' 
                : isWarning 
                  ? 'bg-amber-500/30' 
                  : 'bg-destructive/20'
              : 'bg-proctor-green/20'
          }`}>
            {getIcon()}
          </div>
          <span className="text-sm font-semibold text-foreground">Violations</span>
        </div>
        <div className={`text-xl font-bold transition-all duration-500 ${getTextColor()}`}>
          <span 
            className={`inline-block transition-transform duration-300 ${
              isAnimating ? 'scale-125' : 'scale-100'
            }`}
          >
            {currentViolations}
          </span>
          <span className="text-muted-foreground text-lg"> / {maxViolations}</span>
        </div>
      </div>
      
      {/* Progress bar */}
      <div className="mt-3 w-full bg-muted/50 rounded-full h-2 overflow-hidden">
        <div 
          className={`h-full rounded-full transition-all duration-500 ease-out ${
            isDanger ? 'bg-destructive' : isWarning ? 'bg-amber-500' : currentViolations > 0 ? 'bg-amber-400' : 'bg-proctor-green'
          }`}
          style={{ width: `${(currentViolations / maxViolations) * 100}%` }}
        />
      </div>
      
      {currentViolations > 0 && (
        <p className="text-xs text-muted-foreground mt-2 opacity-0 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          {maxViolations - currentViolations} warning{maxViolations - currentViolations !== 1 ? 's' : ''} remaining before exam termination
        </p>
      )}
    </div>
  );
};

export default ViolationStatusBox;