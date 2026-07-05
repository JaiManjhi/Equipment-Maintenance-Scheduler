import { Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: { box: 'h-7 w-7 rounded-md', icon: 'h-3.5 w-3.5', text: 'text-base' },
  md: { box: 'h-9 w-9 rounded-lg', icon: 'h-4.5 w-4.5', text: 'text-lg' },
  lg: { box: 'h-11 w-11 rounded-xl', icon: 'h-5 w-5', text: 'text-xl' },
};

export function Logo({ className, showWordmark = true, size = 'md' }: LogoProps) {
  const s = sizeMap[size];
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className={cn('flex items-center justify-center bg-primary text-primary-foreground shadow-soft', s.box)}>
        <Wrench className={cn(s.icon)} aria-hidden="true" />
      </div>
      {showWordmark && (
        <span className={cn('font-bold tracking-tight', s.text)}>
          Maintain<span className="text-primary">OS</span>
        </span>
      )}
    </div>
  );
}
