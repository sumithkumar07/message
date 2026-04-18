/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef } from 'react';
import { Screen, Chat, Contact } from './types';
import Navigation from './components/Navigation';
import Header from './components/Header';
import ChatList from './screens/ChatList';
import ContactList from './screens/ContactList';
import Settings from './screens/Settings';
import ChatThread from './screens/ChatThread';
import AddContact from './screens/AddContact';
import Login from './screens/Login';
import { useAuth } from './context/AuthContext';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

export default function App() {
  const { user, profile, loading } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<Screen>('chats');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChat, setSelectedChat] = useState<Chat | Contact | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-6 bg-surface-container-low">
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ repeat: Infinity, duration: 1.5, repeatType: 'reverse' }}
          className="w-12 h-12 bg-white rounded-2xl shadow-xl flex items-center justify-center border border-outline-variant/30"
        >
          <Sparkles className="w-6 h-6 text-primary" />
        </motion.div>
        <p className="mt-4 font-sans font-black text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/40 animate-pulse">Initializing Identity</p>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const focusSearch = () => {
    searchInputRef.current?.focus();
  };

  const handleSelectChat = (chat: Chat | Contact) => {
    setSelectedChat(chat);
    setCurrentScreen('thread');
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'chats':
        return (
          <motion.div
            key="chats"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="flex-1 flex flex-col"
          >
            <Header 
              title="Messages" 
              avatarUrl={profile?.avatarUrl || "https://picsum.photos/seed/self/100"} 
              onSearch={focusSearch}
            />
            <ChatList 
              onSelectChat={handleSelectChat} 
              inputRef={searchInputRef}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
            />
          </motion.div>
        );
      case 'contacts':
        return (
          <motion.div
            key="contacts"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="flex-1 flex flex-col"
          >
            <Header 
              title="Contacts" 
              onSearch={focusSearch}
              showSearch={true}
            />
            <ContactList 
              onAddContact={() => setCurrentScreen('add-contact')} 
              onSelectContact={handleSelectChat}
              inputRef={searchInputRef}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
            />
          </motion.div>
        );
      case 'settings':
        return (
          <motion.div
            key="settings"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="flex-1 flex flex-col"
          >
            <Settings />
          </motion.div>
        );
      case 'thread':
        return (
          <motion.div
            key="thread"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            className="flex-1 flex flex-col h-full absolute inset-0 z-50 bg-surface"
          >
            <ChatThread 
              participant={selectedChat}
              onBack={() => {
                setCurrentScreen('chats');
                setSelectedChat(null);
              }} 
            />
          </motion.div>
        );
      case 'add-contact':
        return (
          <motion.div
            key="add-contact"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="flex-1 flex flex-col h-full absolute inset-0 z-50 bg-surface"
          >
            <AddContact 
              onBack={() => setCurrentScreen('contacts')} 
              onSave={() => setCurrentScreen('contacts')} 
            />
          </motion.div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col overflow-hidden relative">
      <AnimatePresence mode="wait">
        {renderScreen()}
      </AnimatePresence>
      
      {currentScreen !== 'thread' && currentScreen !== 'add-contact' && (
        <Navigation 
          currentScreen={currentScreen} 
          onNavigate={(screen) => {
            setCurrentScreen(screen);
            setSearchQuery(''); // Reset search when switching screens
          }} 
        />
      )}
    </div>
  );
}
