import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  hover?: boolean;
}

export function Card({ children, className = '', onClick, hover = false }: CardProps) {
  const hoverClass = hover ? 'hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 cursor-pointer' : '';
  
  return (
    <div 
      className={`glass-card rounded-2xl p-6 shadow-xl ${hoverClass} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
