import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/src/lib/firebase';
import { cn } from '@/src/lib/utils';
import { LogIn, Github, Mail, Lock, ArrowRight, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-container-low flex items-center justify-center p-6 relative overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-primary/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/3 rounded-full blur-[100px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-white rounded-[2rem] shadow-xl border border-outline-variant/30 flex items-center justify-center mx-auto mb-6 transform rotate-[-4deg]">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h1 className="font-headline text-4xl font-black text-on-surface tracking-tight mb-2">Architect.</h1>
          <p className="font-sans text-on-surface-variant font-medium opacity-60">High-fidelity messaging for creators.</p>
        </div>

        <div className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.06)] border border-outline-variant/40 space-y-8">
          <div className="flex gap-2 p-1 bg-surface-container-low rounded-2xl border border-outline-variant/30">
            <button 
              onClick={() => setIsLogin(true)}
              className={cn(
                "flex-1 py-3 rounded-xl font-sans font-black text-xs uppercase tracking-widest transition-all",
                isLogin ? "bg-white text-primary shadow-sm" : "text-on-surface-variant/40 hover:text-on-surface-variant"
              )}
            >
              Sign In
            </button>
            <button 
              onClick={() => setIsLogin(false)}
              className={cn(
                "flex-1 py-3 rounded-xl font-sans font-black text-xs uppercase tracking-widest transition-all",
                !isLogin ? "bg-white text-primary shadow-sm" : "text-on-surface-variant/40 hover:text-on-surface-variant"
              )}
            >
              Join Now
            </button>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div className="space-y-1">
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant/30" />
                <input 
                  type="email" 
                  placeholder="name@company.com" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-surface-container-low rounded-2xl border border-outline-variant/30 focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none transition-all font-sans font-bold text-sm text-on-surface"
                />
              </div>
            </div>
            <div className="space-y-1">
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant/30" />
                <input 
                  type="password" 
                  placeholder="••••••••" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-surface-container-low rounded-2xl border border-outline-variant/30 focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none transition-all font-sans font-bold text-sm text-on-surface"
                />
              </div>
            </div>

            {error && <p className="text-red-500 text-xs font-bold pl-1">{error}</p>}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-5 bg-primary text-on-primary rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 font-sans font-black text-sm uppercase tracking-widest hover:scale-[1.02] transition-all tap-active disabled:opacity-50 disabled:scale-100"
            >
              {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-outline-variant/40"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-widest font-black text-on-surface-variant/20">
              <span className="bg-white px-4">Or continue with</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={handleGoogleLogin}
              className="flex items-center justify-center gap-3 py-4 border border-outline-variant/40 rounded-2xl hover:bg-surface-container-low transition-all tap-active"
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/pwa/google.svg" className="w-5 h-5" alt="Google" />
              <span className="font-sans font-black text-[10px] uppercase tracking-widest text-on-surface-variant/60">Google</span>
            </button>
            <button 
              onClick={() => alert('Github sign-in coming soon.')}
              className="flex items-center justify-center gap-3 py-4 border border-outline-variant/40 rounded-2xl hover:bg-surface-container-low transition-all tap-active"
            >
              <Github className="w-5 h-5 text-on-surface" />
              <span className="font-sans font-black text-[10px] uppercase tracking-widest text-on-surface-variant/60">Github</span>
            </button>
          </div>
        </div>

        <p className="mt-10 text-center font-sans text-[10px] font-black uppercase tracking-[0.2em] text-on-surface-variant/30 leading-relaxed">
          By continuing, you agree to our<br/>
          <span className="text-primary/40 underline cursor-pointer hover:text-primary transition-colors mx-1">Privacy Policy</span> & 
          <span className="text-primary/40 underline cursor-pointer hover:text-primary transition-colors mx-1">Terms of Service</span>
        </p>
      </motion.div>
    </div>
  );
}
