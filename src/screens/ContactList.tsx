import React, { useState, useEffect } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { Contact, Chat } from '@/src/types';
import { cn } from '@/src/lib/utils';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/src/lib/firebase';
import { useAuth } from '@/src/context/AuthContext';

interface ContactListProps {
  onAddContact: () => void;
  onSelectContact: (chat: Chat) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export default function ContactList({ 
  onAddContact, 
  onSelectContact,
  inputRef, 
  searchQuery = '',
  onSearchChange
}: ContactListProps) {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const contactData: Contact[] = snapshot.docs.map(doc => {
        const data = doc.data();
        const otherId = data.participants.find((p: string) => p !== user.uid);
        return {
          id: otherId,
          chatId: doc.id, // helpful for selection
          name: data.participantNames?.[otherId] || 'Unknown',
          avatarUrl: data.participantAvatars?.[otherId] || `https://picsum.photos/seed/${otherId}/100`,
          status: 'Connected',
          isOnline: false,
        };
      });
      setContacts(contactData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleSelectContact = (contact: any) => {
    onSelectContact({
      id: contact.chatId,
      participantName: contact.name,
      avatarUrl: contact.avatarUrl,
      lastMessage: '',
      lastMessageTime: '',
    });
  };

  const filteredContacts = contacts.filter(contact => 
    contact.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </main>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto pb-24 px-6 space-y-8 no-scrollbar pt-6">
      <section>
        <div className="relative flex items-center w-full bg-surface-container-lowest rounded-full shadow-[0_8px_32px_rgba(42,52,57,0.04)] px-4 py-3 transition-all border border-outline-variant/10">
          <Search className="w-5 h-5 text-on-surface-variant ml-1 mr-3" />
          <input 
            ref={inputRef}
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            className="w-full bg-transparent border-none focus:ring-0 text-on-surface placeholder:text-on-surface-variant/50 text-sm font-medium p-0 outline-none" 
            placeholder="Search individuals..." 
            type="text"
          />
        </div>
      </section>

      <section>
        <button 
          onClick={onAddContact}
          className="w-full flex items-center gap-5 p-6 rounded-[2rem] bg-white shadow-[0_8px_30px_rgba(0,0,0,0.03)] border border-outline-variant/40 hover:scale-[1.01] transition-all group tap-active"
        >
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center text-on-primary shadow-xl group-hover:scale-105 transition-transform">
            <UserPlus className="w-7 h-7 stroke-[2.5px]" />
          </div>
          <div className="flex flex-col text-left">
            <span className="font-headline font-black text-[1.125rem] text-on-surface tracking-tight">New Connection</span>
            <span className="font-sans text-[0.8125rem] text-primary font-black uppercase tracking-[0.1em] opacity-60">Expand Network</span>
          </div>
        </button>
      </section>

      <section className="space-y-4">
        <div className="bg-white rounded-[2.5rem] shadow-[0_12px_40px_rgba(0,0,0,0.02)] border border-outline-variant/30 overflow-hidden divide-y divide-outline-variant/10">
          {filteredContacts.length > 0 ? (
            filteredContacts.map((contact) => (
              <button
                key={contact.id}
                onClick={() => handleSelectContact(contact)}
                className="w-full flex items-center gap-5 p-5 hover:bg-primary/[0.01] transition-all text-left tap-active"
              >
                <div className="relative shrink-0">
                  <div className="w-12 h-12 rounded-2xl overflow-hidden border border-outline-variant/20 shadow-sm group-hover:shadow-md transition-all duration-500">
                    <img 
                      referrerPolicy="no-referrer"
                      src={contact.avatarUrl} 
                      alt={contact.name} 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  {contact.isOnline && (
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full shadow-sm" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <h3 className="font-sans font-black text-[1.0625rem] text-on-surface truncate tracking-tight">{contact.name}</h3>
                  <p className={cn(
                    "font-sans text-[0.8125rem] truncate leading-normal uppercase tracking-wider font-extrabold",
                    contact.isOnline ? 'text-primary' : 'text-on-surface-variant/30'
                  )}>
                    {contact.isOnline ? 'Active now' : contact.status}
                  </p>
                </div>
              </button>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-20 opacity-40">
              <Search className="w-12 h-12 mb-4" />
              <p className="font-headline font-semibold">No results found</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
