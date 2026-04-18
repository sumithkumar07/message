import React, { useState, useEffect } from 'react';
import { Search, UserCheck, UserX, UserPlus, Clock } from 'lucide-react';
import { Chat, ConnectionRequest } from '@/src/types';
import { cn } from '@/src/lib/utils';
import { collection, query, where, onSnapshot, orderBy, doc, updateDoc, setDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { db } from '@/src/lib/firebase';
import { useAuth } from '@/src/context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';

interface ChatListProps {
  onSelectChat: (chat: Chat) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export default function ChatList({ onSelectChat, inputRef, searchQuery = '', onSearchChange }: ChatListProps) {
  const { user, profile } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [requests, setRequests] = useState<ConnectionRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch Chats
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatData: Chat[] = snapshot.docs.map(doc => {
        const data = doc.data();
        const otherParticipantId = data.participants.find((p: string) => p !== user.uid);
        
        return {
          id: doc.id,
          participantName: data.participantNames?.[otherParticipantId] || 'Unknown User',
          avatarUrl: data.participantAvatars?.[otherParticipantId] || `https://picsum.photos/seed/${otherParticipantId}/100`,
          lastMessage: data.lastMessage || 'No messages yet',
          lastMessageTime: data.updatedAt ? new Date(data.updatedAt.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
          unreadCount: data.unreadCounts?.[user.uid] || 0,
        };
      });
      setChats(chatData);
      setLoading(false);
    }, (error) => {
      console.error("Chat listener error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Fetch Requests
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'connectionRequests'),
      where('toId', '==', user.uid),
      where('status', '==', 'pending')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reqData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ConnectionRequest[];
      setRequests(reqData);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAccept = async (request: ConnectionRequest) => {
    if (!user || !profile) return;
    try {
      const chatId = [user.uid, request.fromId].sort().join('_');
      const chatRef = doc(db, 'chats', chatId);

      await setDoc(chatRef, {
        participants: [user.uid, request.fromId],
        participantNames: {
          [user.uid]: profile.name,
          [request.fromId]: request.senderInfo?.name || 'Unknown'
        },
        participantAvatars: {
          [user.uid]: profile.avatarUrl,
          [request.fromId]: request.senderInfo?.avatarUrl || ''
        },
        lastMessage: 'Connection established',
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        unreadCounts: {
          [user.uid]: 0,
          [request.fromId]: 0
        }
      });

      await updateDoc(doc(db, 'connectionRequests', request.id), {
        status: 'accepted'
      });
      
      // Navigate to chat? Optional, for now just let it appear in list
    } catch (err) {
      console.error("Error accepting request:", err);
    }
  };

  const handleIgnore = async (requestId: string) => {
    try {
      await updateDoc(doc(db, 'connectionRequests', requestId), {
        status: 'ignored'
      });
    } catch (err) {
      console.error("Error ignoring request:", err);
    }
  };

  const filteredChats = chats.filter(chat => 
    chat.participantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    chat.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </main>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-y-auto no-scrollbar">
      <div className="px-4 py-4 md:px-6 w-full max-w-3xl mx-auto">
        <div className="relative flex items-center w-full h-12 rounded-full bg-surface-container-lowest shadow-[0_8px_32px_rgba(42,52,57,0.04)] overflow-hidden">
          <Search className="absolute left-4 w-5 h-5 text-on-surface-variant z-10" />
          <input 
            ref={inputRef}
            type="text" 
            placeholder="Search conversations..." 
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            className="w-full h-full bg-transparent border-none focus:ring-0 pl-12 pr-4 text-on-surface font-sans text-base placeholder:text-on-surface-variant/70 outline-none" 
          />
        </div>
      </div>

      <main className="flex-1 w-full max-w-3xl mx-auto flex flex-col gap-6 px-3 md:px-6 mt-4 pb-28">
        {/* Connection Requests Section */}
        <AnimatePresence>
          {requests.length > 0 && !searchQuery && (
            <motion.section 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between px-3">
                <h3 className="font-sans font-black text-[10px] uppercase tracking-[0.2em] text-primary">Connection Requests</h3>
                <span className="w-5 h-5 bg-primary text-on-primary rounded-full flex items-center justify-center text-[9px] font-black shadow-lg shadow-primary/30 animate-pulse">{requests.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {requests.map((request) => (
                  <motion.div 
                    key={request.id}
                    layout
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white/90 border border-primary/10 rounded-[1.75rem] p-4 flex items-center gap-4 shadow-sm"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-outline-variant/20 shadow-sm shrink-0">
                      <img src={request.senderInfo?.avatarUrl} className="w-full h-full object-cover" alt="Sender" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-headline font-black text-on-surface text-sm tracking-tight truncate">{request.senderInfo?.name}</h4>
                      <p className="font-sans text-primary font-black text-[10px]">@{request.senderInfo?.username}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleIgnore(request.id)}
                        className="p-3 bg-surface-container rounded-2xl text-on-surface-variant/40 hover:text-red-500 hover:bg-red-500/5 transition-all tap-active"
                      >
                        <UserX className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => handleAccept(request)}
                        className="flex items-center gap-2 px-5 py-3 bg-primary text-on-primary rounded-2xl font-sans font-black text-[10px] uppercase tracking-widest shadow-lg shadow-primary/20 hover:scale-105 transition-all tap-active"
                      >
                        <UserCheck className="w-4 h-4" />
                        Accept
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <div className="space-y-3">
          {!searchQuery && <h3 className="font-sans font-black text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/40 px-3">Recent Messages</h3>}
          <div className="flex flex-col gap-2.5">
            {filteredChats.length > 0 ? filteredChats.map((chat) => (
          <button
            key={chat.id}
            onClick={() => onSelectChat(chat)}
            className={cn(
              "relative flex items-center gap-4 p-4 rounded-[1.5rem] transition-all duration-300 tap-active text-left w-full border",
              "bg-white/40 border-transparent hover:bg-white hover:border-outline-variant/30 hover:shadow-sm"
            )}
          >
            <div className="relative shrink-0">
              <div className="w-14 h-14 rounded-2xl overflow-hidden border border-outline-variant/10 shadow-sm transition-all duration-500">
                <img 
                  referrerPolicy="no-referrer"
                  src={chat.avatarUrl} 
                  alt={chat.participantName} 
                  className="w-full h-full object-cover" 
                />
              </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col justify-center">
              <div className="flex justify-between items-baseline mb-1">
                <h2 className={cn(
                  "font-headline text-[1.0625rem] text-on-surface truncate tracking-tight transition-all",
                  chat.unreadCount ? "font-black text-primary" : "font-bold"
                )}>
                  {chat.participantName}
                </h2>
                <span className={cn(
                  "font-sans text-[0.7rem] shrink-0 ml-2 uppercase tracking-tighter opacity-60",
                  chat.unreadCount ? "text-primary font-black opacity-100" : "text-on-surface-variant font-bold"
                )}>
                  {chat.lastMessageTime}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <p className={cn(
                  "font-sans text-[0.875rem] truncate leading-tight transition-all",
                  chat.unreadCount ? "text-on-surface font-extrabold" : "text-on-surface-variant/60 font-medium"
                )}>
                  {chat.lastMessage}
                </p>
                {chat.unreadCount > 0 && (
                  <span className="min-w-[1.125rem] h-4.5 flex items-center justify-center bg-primary text-on-primary rounded-full text-[9px] font-black shrink-0 shadow-sm px-1.5 ml-auto">
                    {chat.unreadCount}
                  </span>
                )}
              </div>
            </div>
          </button>
        )) : (
          <div className="flex flex-col items-center justify-center py-20 opacity-40">
            <Search className="w-12 h-12 mb-4" />
            <p className="font-headline font-semibold">No results found</p>
          </div>
        )}
          </div>
        </div>
      </main>
    </div>
  );
}
