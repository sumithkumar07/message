import React, { useState, useEffect } from 'react';
import { ArrowLeft, Search, UserPlus, User, Loader2, AtSign, Check, MessageCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, where, getDocs, limit, doc, serverTimestamp, setDoc, getDoc } from 'firebase/firestore';
import { db } from '@/src/lib/firebase';
import { Contact } from '@/src/types';
import { useAuth } from '@/src/context/AuthContext';
import { cn } from '@/src/lib/utils';

interface AddContactProps {
  onBack: () => void;
  onSave: () => void;
}

export default function AddContact({ onBack, onSave }: AddContactProps) {
  const { user, profile } = useAuth();
  const [queryText, setQueryText] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<(Contact & { relationship?: 'connected' | 'requested' | 'none' })[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQuery = queryText.trim().replace('@', '');
    if (!cleanQuery) return;

    setLoading(true);
    setHasSearched(true);
    try {
      // 1. Search users
      let q = query(collection(db, 'users'), where('username', '==', cleanQuery.toLowerCase()), limit(5));
      let snap = await getDocs(q);
      
      if (snap.empty && !queryText.includes('@')) {
        q = query(collection(db, 'users'), where('email', '==', cleanQuery.toLowerCase()), limit(5));
        snap = await getDocs(q);
      }

      const users = await Promise.all(snap.docs
        .filter(d => d.id !== user?.uid)
        .map(async (d) => {
          const userData = d.data();
          
          // 2. Check relationship status
          // Check for existing chat
          const chatId = [user?.uid, d.id].sort().join('_');
          const chatSnap = await getDoc(doc(db, 'chats', chatId));
          if (chatSnap.exists()) return { id: d.id, ...userData, relationship: 'connected' } as any;

          // Check for outgoing request
          const outgoingId = `${user?.uid}_${d.id}`;
          const outSnap = await getDoc(doc(db, 'connectionRequests', outgoingId));
          if (outSnap.exists() && outSnap.data().status === 'pending') return { id: d.id, ...userData, relationship: 'requested' } as any;

          // Check for incoming request
          const incomingId = `${d.id}_${user?.uid}`;
          const incSnap = await getDoc(doc(db, 'connectionRequests', incomingId));
          if (incSnap.exists() && incSnap.data().status === 'pending') return { id: d.id, ...userData, relationship: 'requested' } as any;

          return { id: d.id, ...userData, relationship: 'none' } as any;
        }));

      setResults(users);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const sendRequest = async (targetUser: Contact) => {
    if (!user || !profile) return;
    setIsProcessing(targetUser.id);
    
    try {
      const requestId = `${user.uid}_${targetUser.id}`;
      await setDoc(doc(db, 'connectionRequests', requestId), {
        fromId: user.uid,
        toId: targetUser.id,
        status: 'pending',
        createdAt: serverTimestamp(),
        senderInfo: {
          name: profile.name,
          username: profile.username,
          avatarUrl: profile.avatarUrl
        }
      });
      
      setResults(prev => prev.map(u => u.id === targetUser.id ? { ...u, relationship: 'requested' } : u));
    } catch (err) {
      console.error("Error sending connection request:", err);
      alert('Failed to send request.');
    } finally {
      setIsProcessing(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-surface h-full">
      <header className="glass-header flex items-center gap-4 px-6 py-4">
        <button 
          onClick={onBack}
          className="text-primary hover:bg-surface-container transition-colors p-2 -ml-2 rounded-full cursor-pointer tap-active"
        >
          <ArrowLeft className="w-6 h-6 stroke-[2.5px]" />
        </button>
        <h1 className="font-headline font-black text-xl text-on-surface tracking-tight">Expand Network</h1>
      </header>

      <main className="flex-1 px-6 py-10 max-w-2xl mx-auto w-full space-y-12 overflow-y-auto no-scrollbar">
        <div className="text-center space-y-3">
          <div className="w-20 h-20 bg-primary/5 rounded-[2rem] flex items-center justify-center mx-auto border border-primary/10 shadow-inner">
            <AtSign className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h2 className="font-headline text-2xl font-black text-on-surface tracking-tight">Find Professionals</h2>
            <p className="font-sans text-on-surface-variant/60 font-medium text-sm">Search by @handle or email address.</p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="relative group">
          <div className="absolute left-6 top-1/2 -translate-y-1/2">
            {loading ? <Loader2 className="w-6 h-6 text-primary animate-spin" /> : <Search className="w-6 h-6 text-on-surface-variant/30 group-focus-within:text-primary transition-colors" />}
          </div>
          <input 
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="e.g @username or name@company.com"
            className="w-full bg-white border border-outline-variant/40 rounded-[2.5rem] py-6 pl-16 pr-8 text-on-surface font-sans font-bold text-lg focus:ring-4 focus:ring-primary/5 focus:border-primary transition-all outline-none shadow-sm"
          />
        </form>

        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {results.length > 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-[2.5rem] border border-outline-variant/40 shadow-[0_12px_40px_rgba(0,0,0,0.03)] overflow-hidden divide-y divide-outline-variant/10"
              >
                {results.map((targetUser) => {
                  const relationship = targetUser.relationship || 'none';
                  const isProcessingThis = isProcessing === targetUser.id;

                  return (
                    <div
                      key={targetUser.id}
                      className="w-full p-6 flex items-center gap-5 hover:bg-primary/[0.01] transition-colors"
                    >
                      <div className="w-16 h-16 rounded-2xl overflow-hidden border border-outline-variant/20 shadow-sm">
                        <img src={targetUser.avatarUrl} className="w-full h-full object-cover" alt={targetUser.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-headline font-black text-on-surface text-[1.125rem] tracking-tight">{targetUser.name}</h4>
                        <div className="flex items-center gap-2">
                          <span className="text-primary font-sans font-black text-xs">@{targetUser.username}</span>
                        </div>
                      </div>
                      
                      {relationship === 'connected' ? (
                        <div className="px-6 py-3 rounded-2xl bg-primary/5 text-primary font-sans font-black text-[10px] uppercase tracking-widest flex items-center gap-2 border border-primary/10">
                          <MessageCircle className="w-4 h-4" />
                          Connected
                        </div>
                      ) : (
                        <button
                          onClick={() => relationship === 'none' && sendRequest(targetUser)}
                          disabled={relationship === 'requested' || isProcessingThis}
                          className={cn(
                            "px-6 py-3 rounded-2xl font-sans font-black text-[11px] uppercase tracking-widest transition-all tap-active shrink-0 flex items-center gap-2",
                            relationship === 'requested' || isProcessingThis
                              ? "bg-surface-container text-on-surface-variant/40" 
                              : "bg-primary text-on-primary shadow-lg shadow-primary/20 hover:scale-105"
                          )}
                        >
                          {isProcessingThis ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : relationship === 'requested' ? (
                            <>
                              <Check className="w-4 h-4" />
                              Sent
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-4 h-4" />
                              Connect
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            ) : hasSearched && !loading && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-10 opacity-40"
              >
                <div className="w-16 h-16 bg-surface-container rounded-full flex items-center justify-center mx-auto mb-4 grayscale">
                  <User className="w-8 h-8" />
                </div>
                <p className="font-headline font-black text-lg">No nodes found</p>
                <p className="font-sans font-bold text-xs uppercase tracking-widest mt-1">Check the handle or search by email</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
