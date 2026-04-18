import { MessageSquare, Users, Settings } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';
import { Screen } from '@/src/types';

interface NavigationProps {
  currentScreen: Screen;
  onNavigate: (screen: Screen) => void;
}

export default function Navigation({ currentScreen, onNavigate }: NavigationProps) {
  const tabs = [
    { id: 'chats', label: 'Chats', icon: MessageSquare },
    { id: 'contacts', label: 'Contacts', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="fixed bottom-0 w-full z-50 rounded-t-[2.5rem] bg-white/70 backdrop-blur-3xl border-t border-outline-variant/40 shadow-[0_-8px_40px_rgba(0,0,0,0.04)] flex justify-around items-center h-24 px-8 pb-safe md:hidden">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = currentScreen === tab.id || (tab.id === 'chats' && currentScreen === 'thread');
        
        return (
          <button
            key={tab.id}
            onClick={() => onNavigate(tab.id as Screen)}
            className={cn(
              "flex flex-col items-center justify-center px-4 py-2 transition-all duration-300 rounded-2xl relative tap-active",
              isActive 
                ? "text-primary scale-100" 
                : "text-on-surface-variant/40 hover:text-primary hover:bg-primary/[0.02]"
            )}
          >
            {isActive && (
              <motion.div 
                layoutId="nav-active"
                className="absolute inset-0 bg-primary/[0.04] rounded-2xl -z-10"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
              />
            )}
            <Icon className={cn("w-6 h-6 mb-1.5 transition-all text-current", isActive ? "stroke-[2.5px] scale-110" : "stroke-[1.8px] scale-100")} />
            <span className={cn("font-sans text-[10px] tracking-widest uppercase transition-all", isActive ? "font-black opacity-100" : "font-semibold opacity-40")}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
