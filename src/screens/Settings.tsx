import React, { useState, useRef } from 'react';
import { Bell, Shield, Database, LogOut, ChevronRight, Camera, User, Share2, X, Save, Copy, Check, AtSign } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { signOut } from 'firebase/auth';
import { doc, updateDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '@/src/lib/firebase';
import { useAuth } from '@/src/context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';

export default function Settings() {
  const { user, profile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [detailView, setDetailView] = useState<'privacy' | 'data' | null>(null);
  const [copied, setCopied] = useState(false);
  const [editName, setEditName] = useState(profile?.name || '');
  const [editUsername, setEditUsername] = useState(profile?.username || '');
  const [editStatus, setEditStatus] = useState(profile?.status || '');
  const [editAvatar, setEditAvatar] = useState(profile?.avatarUrl || '');
  const [isSaving, setIsSaving] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const settingsItems = [
    { 
      title: 'Notifications', 
      description: 'Manage alerts, sounds, and badges', 
      icon: Bell, 
      type: 'toggle',
      value: notificationsEnabled,
      onAction: () => setNotificationsEnabled(!notificationsEnabled)
    },
    { 
      title: 'Privacy', 
      description: 'Control who sees your activity', 
      icon: Shield, 
      type: 'link', 
      onAction: () => setDetailView('privacy')
    },
    { 
      title: 'Data Usage', 
      description: 'Storage and media quality', 
      icon: Database, 
      type: 'link',
      onAction: () => setDetailView('data')
    },
  ];

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogout = async () => {
    if (confirm('Are you sure you want to log out?')) {
      await signOut(auth);
    }
  };

  const handleShare = () => {
    const shareText = `Connect with me on Architect! My Handle: @${profile?.username}`;
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setIsSaving(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          avatarUrl: base64String,
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        console.error("Error uploading avatar:", error);
        alert('Failed to upload image. Please try a smaller file.');
      } finally {
        setIsSaving(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const openEdit = () => {
    setEditName(profile?.name || '');
    setEditUsername(profile?.username || '');
    setEditStatus(profile?.status || '');
    setEditAvatar(profile?.avatarUrl || '');
    setUsernameError('');
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    setUsernameError('');
    try {
      // Validate username format
      const handleRegex = /^[a-zA-Z0-9_]{3,20}$/;
      if (!handleRegex.test(editUsername)) {
        setUsernameError('Use 3-20 characters');
        setIsSaving(false);
        return;
      }

      // Check uniqueness if changed
      if (editUsername !== profile?.username) {
        const q = query(collection(db, 'users'), where('username', '==', editUsername));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          setUsernameError('Handle taken');
          setIsSaving(false);
          return;
        }
      }

      await updateDoc(doc(db, 'users', user.uid), {
        name: editName,
        username: editUsername,
        status: editStatus,
        avatarUrl: editAvatar,
        updatedAt: serverTimestamp()
      });
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      alert('Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto pb-28 no-scrollbar pt-10 relative">
      <main className="px-6 max-w-3xl mx-auto flex flex-col gap-10">
        {/* Profile Identity Card */}
        <section className="bg-white rounded-[2.5rem] p-10 shadow-[0_12px_40px_rgba(0,0,0,0.03)] flex flex-col sm:flex-row items-center sm:items-start gap-10 relative overflow-hidden border border-outline-variant/40">
          <div className="relative group shrink-0">
            <div className="w-32 h-32 rounded-[2.75rem] overflow-hidden shadow-2xl border-4 border-white ring-1 ring-primary/10">
              <img 
                referrerPolicy="no-referrer"
                src={profile?.avatarUrl || "https://picsum.photos/seed/sumith/300"} 
                alt="Profile" 
                className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700" 
              />
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={handleFileUpload}
            />
            <button 
              className="absolute bottom-0 right-0 w-11 h-11 bg-primary text-on-primary rounded-2xl flex items-center justify-center shadow-xl border-[6px] border-white hover:scale-110 transition-transform cursor-pointer tap-active disabled:opacity-50"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSaving}
            >
              {isSaving ? (
                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                <Camera className="w-5 h-5 stroke-[2.5px]" />
              )}
            </button>
          </div>
          
          <div className="flex-1 text-center sm:text-left space-y-3 pt-2">
            <div>
              <h2 className="font-headline text-3xl font-black text-on-surface tracking-tight group-hover:text-primary transition-colors">{profile?.name || 'User'}</h2>
              <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-2">
                <span className="text-primary font-sans font-black text-sm">@{profile?.username}</span>
                <span className="hidden sm:inline text-outline-variant font-black">•</span>
                <p className="font-sans text-primary font-black uppercase text-[11px] tracking-[0.2em] opacity-80">{profile?.status || 'Online'}</p>
              </div>
            </div>
            <p className="font-sans text-sm text-on-surface-variant font-semibold leading-relaxed max-w-xs opacity-70 italic">
              {profile?.email}
            </p>
          </div>
        </section>

        {/* Action Grid */}
        <section className="grid grid-cols-2 gap-4">
          <button 
            onClick={openEdit}
            className="flex items-center justify-center gap-3 p-5 bg-white rounded-3xl border border-outline-variant/40 shadow-sm hover:shadow-md transition-all tap-active font-sans font-black text-[12px] uppercase tracking-widest text-on-surface/60 hover:text-primary"
          >
            <User className="w-5 h-5" />
            Edit Profile
          </button>
          <button 
            onClick={handleShare}
            className="flex items-center justify-center gap-3 p-5 bg-primary text-on-primary rounded-3xl shadow-xl hover:shadow-primary/30 transition-all tap-active font-sans font-black text-[12px] uppercase tracking-widest relative overflow-hidden"
          >
            {copied ? (
              <motion.div initial={{ y: 20 }} animate={{ y: 0 }} className="flex items-center gap-2">
                <Check className="w-5 h-5" />
                Copied
              </motion.div>
            ) : (
              <>
                <Share2 className="w-5 h-5" />
                Share
              </>
            )}
          </button>
        </section>

        {/* Edit Dialog */}
        <AnimatePresence>
          {isEditing && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsEditing(false)}
                className="fixed inset-0 bg-on-surface/50 backdrop-blur-md z-[100]"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-lg bg-white rounded-[3rem] p-10 z-[101] shadow-[0_32px_128px_rgba(0,0,0,0.15)] border border-outline-variant/20"
              >
                <div className="flex justify-between items-center mb-8">
                  <h3 className="font-headline text-2xl font-black text-on-surface tracking-tight">Edit Identity</h3>
                  <button 
                    onClick={() => setIsEditing(false)}
                    className="p-3 bg-surface-container rounded-2xl text-on-surface-variant/40 hover:text-primary transition-colors cursor-pointer tap-active"
                  >
                    <X className="w-6 h-6 stroke-[3px]" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="font-sans text-[10px] font-black uppercase tracking-[0.2em] text-primary opacity-60 ml-4">Full Name</label>
                    <input 
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-surface-container-low border border-outline-variant/10 rounded-2xl p-4 font-sans font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                      placeholder="Your name"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="font-sans text-[10px] font-black uppercase tracking-[0.2em] text-primary opacity-60 ml-4">Unique Handle</label>
                    <div className="relative">
                      <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant/30" />
                      <input 
                        value={editUsername}
                        onChange={(e) => setEditUsername(e.target.value.toLowerCase())}
                        className={cn(
                          "w-full bg-surface-container-low border border-outline-variant/10 rounded-2xl p-4 pl-10 font-sans font-bold text-on-surface focus:outline-none focus:ring-2 transition-all",
                          usernameError ? "focus:ring-red-500/20 border-red-500/20" : "focus:ring-primary/20"
                        )}
                        placeholder="username"
                      />
                    </div>
                    {usernameError && <p className="text-[10px] font-black text-red-500 ml-4 uppercase tracking-wider">{usernameError}</p>}
                  </div>
                  <div className="space-y-2">
                    <label className="font-sans text-[10px] font-black uppercase tracking-[0.2em] text-primary opacity-60 ml-4">Status Mood</label>
                    <input 
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="w-full bg-surface-container-low border border-outline-variant/10 rounded-2xl p-4 font-sans font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                      placeholder="What's your vibe today?"
                    />
                  </div>
                </div>

                <div className="mt-10 flex gap-4">
                  <button 
                    onClick={() => setIsEditing(false)}
                    className="flex-1 p-5 bg-surface-container rounded-3xl font-sans font-black text-[12px] uppercase tracking-widest text-on-surface-variant/40 hover:bg-surface-container-high transition-all tap-active"
                  >
                    Cancel
                  </button>
                  <button 
                    disabled={isSaving}
                    onClick={handleSave}
                    className="flex-1 p-5 bg-primary text-on-primary rounded-3xl font-sans font-black text-[12px] uppercase tracking-widest shadow-xl shadow-primary/20 flex items-center justify-center gap-2 tap-active disabled:opacity-50"
                  >
                    {isSaving ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : <Save className="w-5 h-5" />}
                    Save Changes
                  </button>
                </div>
              </motion.div>
            </>
          )}

          {detailView && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDetailView(null)} className="fixed inset-0 bg-on-surface/50 backdrop-blur-md z-[100]" />
              <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-lg bg-white rounded-[3rem] p-10 z-[101] shadow-[0_32px_128px_rgba(0,0,0,0.15)] border border-outline-variant/20">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-headline text-2xl font-black text-on-surface tracking-tight uppercase">{detailView} Information</h3>
                  <button onClick={() => setDetailView(null)} className="p-3 bg-surface-container rounded-2xl text-on-surface-variant/40 hover:text-primary transition-colors cursor-pointer tap-active">
                    <X className="w-6 h-6 stroke-[3px]" />
                  </button>
                </div>
                <div className="font-sans text-on-surface-variant/70 leading-relaxed text-sm space-y-4">
                  {detailView === 'privacy' ? (
                    <>
                      <p>Your identity is protected. We use **End-to-End Field Encryption** for all metadata.</p>
                      <p>Only verified nodes in your network can see your active status. You can toggle this visibility in real-time.</p>
                    </>
                  ) : (
                    <>
                      <p>Currently using **2.4MB / 1GB** of cloud storage for your high-fidelity media.</p>
                      <p>Media quality is set to **Auto-HD**. Large files are automatically compressed using our proprietary edge-engine.</p>
                    </>
                  )}
                </div>
                <button onClick={() => setDetailView(null)} className="mt-8 w-full p-5 bg-surface-container rounded-3xl font-sans font-black text-[12px] uppercase tracking-widest text-on-surface transition-all tap-active">
                  Got it
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Settings List */}
        <section className="bg-white rounded-[2.5rem] shadow-[0_12px_40px_rgba(0,0,0,0.02)] border border-outline-variant/40 overflow-hidden divide-y divide-outline-variant/10">
          {settingsItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={index} className="flex items-center justify-between p-6 hover:bg-primary/[0.01] transition-colors group">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-surface-container-low flex items-center justify-center text-on-surface-variant/40 group-hover:bg-primary/5 group-hover:text-primary transition-all shadow-inner">
                    <Icon className={cn("w-7 h-7 transition-all stroke-[1.8px]", "group-hover:scale-110")} />
                  </div>
                  <div>
                    <h3 className="font-sans font-black text-on-surface text-[1.0625rem] tracking-tight">{item.title}</h3>
                    <p className="font-sans text-[0.8125rem] text-on-surface-variant/50 font-bold uppercase tracking-wider">{item.description}</p>
                  </div>
                </div>
                {item.type === 'toggle' ? (
                  <button 
                    onClick={item.onAction}
                    className={cn(
                      "w-16 h-9 rounded-full p-1.5 transition-all duration-500 relative focus:outline-none",
                      item.value ? "bg-primary" : "bg-outline-variant/30"
                    )}
                  >
                    <div className={cn(
                      "w-6 h-6 bg-white rounded-full shadow-lg transition-all duration-500 transform",
                      item.value ? "translate-x-7 scale-110" : "translate-x-0 scale-90"
                    )} />
                  </button>
                ) : (
                  <button 
                    onClick={item.onAction}
                    className="p-3 text-outline-variant hover:text-primary transition-colors cursor-pointer tap-active"
                  >
                    <ChevronRight className="w-7 h-7 stroke-[2.5px]" />
                  </button>
                )}
              </div>
            );
          })}
        </section>

        {/* Destructive Action */}
        <button 
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-4 p-6 rounded-3xl border-2 border-red-500/5 text-red-500/40 font-sans font-black text-[13px] uppercase tracking-[0.2em] hover:bg-red-500 hover:text-white hover:border-red-500 transition-all shadow-sm tap-active"
        >
          <LogOut className="w-6 h-6 stroke-[2.5px]" />
          Sign Out
        </button>
      </main>
    </div>
  );
}
