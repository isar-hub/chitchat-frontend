import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GlowButton } from '@/components/ui/GlowButton';
import { SelectableCard } from '@/components/ui/SelectableCard';
import { Check, User, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

import { useAuthStore } from '../store/authStore';

export default function Onboarding() {
  const navigate = useNavigate();
  const [gender, setGender] = useState<'male' | 'female' | 'others' | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const { signInWithGoogle, continueAsGuest, setMyGender } = useAuthStore();

  const canProceed = !!gender && agreed;

  const handleGuest = async () => {
    if (!canProceed) return;
    setError(null);
    setSigningIn(true);
    try {
      setMyGender(gender!);
      await continueAsGuest();
      navigate('/desktop');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogle = async () => {
    if (!canProceed) return;
    setError(null);
    setSigningIn(true);
    try {
      setMyGender(gender!);
      await signInWithGoogle();
      navigate('/desktop');
    } catch (err) {
      const error = err as { code?: string; message?: string };
      // Ignore user-cancelled popup — not an error worth showing
      if (error?.code !== 'auth/popup-closed-by-user' && error?.code !== 'auth/cancelled-popup-request') {
        setError(getErrorMessage(err));
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row items-center justify-center min-h-screen px-4 py-8 max-w-md md:max-w-5xl mx-auto md:gap-16 w-full">
      {/* Header / Logo */}
      <div className="flex flex-col items-center md:items-start mb-10 md:mb-0 text-center md:text-left flex-1 w-full">
        <div className="w-16 h-16 rounded-2xl bg-[#291825] flex items-center justify-center mb-6 shadow-glow-primary">
          <div className="relative w-8 h-8">
            <div className="absolute top-0 right-0 w-4 h-4 rounded-full border-2 border-primary" />
            <div className="absolute bottom-0 left-0 w-5 h-5 rounded-full border-2 border-primary" />
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-primary" />
          </div>
        </div>
        <h1 className="text-4xl font-bold mb-2 tracking-tight">YapShap</h1>
        <p className="text-text-secondary text-lg">Talk to strangers.</p>
        <p className="text-text-secondary text-lg">Stay anonymous.</p>
      </div>

      {/* Main Card */}
      <div className="w-full flex-1 bg-[#2A1D27] rounded-[32px] p-6 pb-8 shadow-2xl relative">
        <h2 className="text-3xl font-bold text-primary mb-2">Hey Stranger</h2>
        <p className="text-xl mb-4">Before you start...</p>
        <p className="text-text-secondary text-sm mb-6 max-w-[90%]">
          Select your gender so we can match you with the right people
        </p>

        <p className="font-bold mb-4">I am :</p>

        {/* Gender Selection */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <SelectableCard
            selected={gender === 'male'}
            onClick={() => setGender('male')}
            className="aspect-[4/5] gap-2"
          >
            <div className={cn("p-2 rounded-full", gender === 'male' ? "text-primary" : "text-text-secondary")}>
              <User size={32} />
            </div>
            <span className={cn("font-medium", gender === 'male' ? "text-primary" : "text-white")}>Male</span>
          </SelectableCard>

          <SelectableCard
            selected={gender === 'female'}
            onClick={() => setGender('female')}
            className="aspect-[4/5] gap-2"
          >
            <div className={cn("p-2 rounded-full", gender === 'female' ? "text-primary" : "text-text-secondary")}>
              <User size={32} />
            </div>
            <span className={cn("font-medium", gender === 'female' ? "text-primary" : "text-white")}>Female</span>
          </SelectableCard>

          <SelectableCard
            selected={gender === 'others'}
            onClick={() => setGender('others')}
            className="aspect-[4/5] gap-2"
          >
            <div className={cn("p-2 rounded-full", gender === 'others' ? "text-primary" : "text-text-secondary")}>
              <Users size={32} />
            </div>
            <span className={cn("font-medium", gender === 'others' ? "text-primary" : "text-white")}>Others</span>
          </SelectableCard>
        </div>

        <p className="text-xs text-text-secondary mb-8">
          You can't change your gender after you register
        </p>

        <div className="h-[1px] w-full bg-surface-light mb-6" />

        {/* Terms Agreement */}
        <label className="flex items-start gap-3 mb-8 cursor-pointer">
          <div className="relative flex items-start mt-0.5 shrink-0">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
            />
            <div className="w-5 h-5 rounded-md border-2 border-white/60 bg-white/5 peer-checked:bg-primary peer-checked:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/60 flex items-center justify-center transition-colors">
              {agreed && <Check size={14} strokeWidth={3.5} className="text-white" />}
            </div>
          </div>
          <p className="text-sm text-text-secondary leading-tight">
            I'm at least <span className="font-bold text-white">18 years old</span> and have read and agree to the{' '}
            <a href="/terms" target="_blank" rel="noopener" className="font-bold text-white underline underline-offset-2 hover:text-primary">Terms of service</a> and <a href="/privacy" target="_blank" rel="noopener" className="font-bold text-white underline underline-offset-2 hover:text-primary">privacy policy</a>
          </p>
        </label>

        {/* Error banner */}
        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Start Buttons */}
        <div className="flex flex-col gap-3 mb-6">
          <GlowButton
            size="full"
            disabled={!canProceed || signingIn}
            onClick={handleGuest}
            className="uppercase tracking-wider text-sm md:text-base font-bold"
          >
            {signingIn ? 'Signing in...' : 'CONTINUE AS GUEST'}
          </GlowButton>

          {/* Google button — requires both gender AND terms (consistent with guest flow) */}
          <button
            disabled={!canProceed || signingIn}
            onClick={handleGoogle}
            className="w-full h-14 rounded-2xl bg-white text-black flex items-center justify-center gap-3 font-bold text-sm tracking-wide disabled:opacity-50 transition-transform active:scale-[0.98]"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            CONTINUE WITH GOOGLE
          </button>
        </div>
      </div>
    </div>
  );
}

function getErrorMessage(err: unknown): string {
  const error = err as { code?: string; message?: string } | null;
  switch (error?.code) {
    case 'auth/network-request-failed':
      return 'No internet connection. Please check your network and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled. Please contact support.';
    case 'auth/internal-error':
      return 'Something went wrong on our end. Please try again.';
    default:
      return 'Sign-in failed. Please try again.';
  }
}
