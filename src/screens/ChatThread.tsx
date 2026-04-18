import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Search, Plus, Send, CheckCheck, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Message, Chat, Contact } from '@/src/types';
import { cn } from '@/src/lib/utils';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, increment } from 'firebase/firestore';
import { db } from '@/src/lib/firebase';
import { useAuth } from '@/src/context/AuthContext';

interface ChatThreadProps {
  onBack: () => void;
  participant: Chat | Contact | null;
}

export default function ChatThread({ onBack, participant }: ChatThreadProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const participantName = participant && ('participantName' in participant ? participant.participantName : participant.name) || 'Unknown';
  const participantAvatar = participant?.avatarUrl || `https://picsum.photos/seed/${participantName}/100`;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (!participant?.id || !user) return;

    // Clear unread count when opening the chat
    const chatRef = doc(db, 'chats', participant.id);
    updateDoc(chatRef, {
      [`unreadCounts.${user.uid}`]: 0
    }).catch(err => console.error("Error clearing unread counts:", err));

    const q = query(
      collection(db, 'chats', participant.id, 'messages'),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgData: Message[] = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          text: data.text,
          imageUrl: data.imageUrl,
          senderId: data.senderId,
          timestamp: data.timestamp ? new Date(data.timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
          status: data.status,
        };
      });
      setMessages(msgData);
      setLoading(false);
      setTimeout(scrollToBottom, 100);
    });

    return () => unsubscribe();
  }, [participant?.id, user]);

  const handleSend = async (text?: string, imageUrl?: string) => {
    if ((!inputText.trim() && !imageUrl) || !user || !participant?.id) return;

    const content = text || inputText;
    if (!imageUrl) setInputText('');

    try {
      await addDoc(collection(db, 'chats', participant.id, 'messages'), {
        text: content,
        imageUrl: imageUrl || null,
        senderId: user.uid,
        timestamp: serverTimestamp(),
        status: 'sent'
      });
      
      const otherParticipantId = participant.id.split('_').find(id => id !== user.uid);
      
      await updateDoc(doc(db, 'chats', participant.id), {
        lastMessage: imageUrl ? 'Sent an image' : content,
        updatedAt: serverTimestamp(),
        lastMessageSenderId: user.uid,
        ...(otherParticipantId ? { [`unreadCounts.${otherParticipantId}`]: increment(1) } : {})
      });
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !participant?.id) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      await handleSend('', base64String);
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const filteredMessages = messages.filter(msg => 
    msg.text?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-surface-container-low">
      {/* Header */}
      <header className="glass-header flex justify-between items-center w-full px-6 py-4">
        <div className="flex items-center gap-4 flex-1">
          <button 
            onClick={onBack}
            className="text-primary hover:bg-primary/[0.03] transition-colors p-2 -ml-2 rounded-full flex items-center justify-center cursor-pointer tap-active"
          >
            <ArrowLeft className="w-6 h-6 stroke-[2.5px]" />
          </button>
          
          <AnimatePresence mode="wait">
            {!isSearching ? (
              <motion.div 
                key="title"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-2xl overflow-hidden shrink-0 border border-outline-variant/30 shadow-sm">
                  <img referrerPolicy="no-referrer" src={participantAvatar} alt={participantName} className="w-full h-full object-cover" />
                </div>
                <div>
                  <h1 className="font-headline font-black text-lg tracking-tight text-on-surface line-clamp-1">{participantName}</h1>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/40">Network Online</span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="search"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex-1 px-2"
              >
                <input 
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search messages..."
                  className="w-full bg-transparent font-sans font-bold text-lg text-on-surface outline-none placeholder:text-on-surface-variant/20"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <button 
          onClick={() => {
            setIsSearching(!isSearching);
            setSearchQuery('');
          }}
          className={cn(
            "p-3 rounded-2xl transition-all cursor-pointer tap-active",
            isSearching ? "bg-primary text-on-primary shadow-lg" : "text-on-surface-variant/40 hover:text-primary hover:bg-primary/5"
          )}
        >
          {isSearching ? <X className="w-6 h-6 stroke-[3px]" /> : <Search className="w-6 h-6 stroke-[2px]" />}
        </button>
      </header>

      {/* Messages Area */}
      <main className="flex-1 overflow-y-auto no-scrollbar px-5 sm:px-8 py-10 flex flex-col gap-10">
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center opacity-30">
            <Search className="w-12 h-12 mb-4" />
            <p className="font-headline font-black text-lg">{searchQuery ? 'No messages match your search' : 'Start a high-fidelity conversation'}</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {filteredMessages.map((msg) => {
              const isOther = msg.senderId !== user?.uid;
              return (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`flex gap-3 max-w-[85%] md:max-w-[70%] ${isOther ? '' : 'self-end flex-row-reverse'}`}
                >
                  {isOther && (
                    <div className="w-7 h-7 rounded-lg self-end mb-1 shrink-0 bg-white overflow-hidden border border-outline-variant/30 shadow-sm">
                      <img src={participantAvatar} className="w-full h-full object-cover" alt="Avatar" />
                    </div>
                  )}
                  <div className={`flex flex-col gap-2 ${isOther ? 'items-start' : 'items-end'}`}>
                    <div className={cn(
                      "overflow-hidden transition-all",
                      isOther 
                        ? "bg-white text-on-surface border border-outline-variant/30 shadow-sm rounded-[1.25rem] rounded-bl-sm" 
                        : "bg-primary text-on-primary shadow-[0_8px_30px_rgba(79,70,229,0.15)] rounded-[1.25rem] rounded-br-sm"
                    )}>
                      {msg.imageUrl && (
                        <img src={msg.imageUrl} className="w-full max-h-64 object-cover" alt="Attached" />
                      )}
                      {msg.text && (
                        <div className="p-4 font-sans text-[0.9375rem] leading-relaxed break-words">{msg.text}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 px-1">
                      <span className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant/30">{msg.timestamp}</span>
                      {!isOther && (
                        <CheckCheck className={cn("w-3.5 h-3.5", msg.status === 'read' ? "text-primary" : "text-on-surface-variant/20")} />
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <footer className="footer-gradient px-4 pb-10 pt-4 z-10 relative">
        <div className="relative bg-white/90 backdrop-blur-2xl rounded-[2.5rem] border border-outline-variant/40 flex items-end p-2 shadow-[0_20px_50px_rgba(0,0,0,0.08)] max-w-3xl mx-auto">
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleFileUpload} 
          />
          <button 
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="p-3.5 text-on-surface-variant/40 hover:text-primary transition-all shrink-0 flex items-center justify-center rounded-2xl hover:bg-primary/5 cursor-pointer tap-active disabled:opacity-50"
          >
            {isUploading ? <Loader2 className="w-7 h-7 text-primary animate-spin" /> : <Plus className="w-7 h-7 stroke-[2.5px]" />}
          </button>
          <textarea 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-4 px-3 font-sans font-bold text-[0.9375rem] text-on-surface placeholder:text-on-surface-variant/20 max-h-32 min-h-[56px] focus:outline-none" 
            placeholder="Write something..." 
            rows={1}
          />
          <button 
            onClick={() => handleSend()}
            disabled={!inputText.trim()}
            className={cn(
              "p-4 rounded-full shrink-0 ml-2 transition-all flex items-center justify-center shadow-2xl cursor-pointer tap-active",
              inputText.trim() 
                ? "bg-primary text-on-primary scale-100 opacity-100" 
                : "bg-surface-container text-on-surface-variant/20 scale-90 opacity-50 cursor-not-allowed"
            )}
          >
            <Send className="w-5 h-5 fill-current" />
          </button>
        </div>
      </footer>
    </div>
  );
}
