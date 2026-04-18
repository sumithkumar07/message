import { ArrowLeft, Search } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Screen } from '@/src/types';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  avatarUrl?: string;
  showSearch?: boolean;
  onSearch?: () => void;
}

export default function Header({ 
  title, 
  showBack, 
  onBack, 
  avatarUrl,
  showSearch = true,
  onSearch
}: HeaderProps) {
  return (
    <header className="glass-header flex justify-between items-center w-full px-6 py-4 transition-all">
      <div className="flex items-center gap-4">
        {showBack && (
          <button 
            onClick={onBack}
            className="text-primary hover:bg-surface-container transition-colors p-2 -ml-2 rounded-full flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        
        {avatarUrl && !showBack && (
          <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-outline-variant/10">
            <img 
              referrerPolicy="no-referrer"
              src={avatarUrl} 
              alt="Profile" 
              className="w-full h-full object-cover" 
            />
          </div>
        )}

        <h1 className={cn(
          "font-headline font-bold text-lg tracking-tight text-primary",
          !showBack && !avatarUrl && "text-4xl", // Special for main headers like "Settings"
          showBack && "text-primary"
        )}>
          {title}
        </h1>
      </div>

      {showSearch && (
        <button 
          onClick={onSearch}
          className="text-primary hover:bg-surface-container transition-colors p-2 rounded-full flex items-center justify-center cursor-pointer"
        >
          <Search className="w-6 h-6" />
        </button>
      )}
    </header>
  );
}
