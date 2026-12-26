import React, { useState } from 'react';
import {
  Mail,
  Lock,
  ArrowRight,
  Leaf,
  Truck,
  Snowflake,
  ShieldCheck,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider, BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase';
import { MandiPulseLogo } from './MandiPulseLogo';
import { ROLE_DEFINITIONS, UserRole } from '../data/agriData';

const LOGIN_BG = '/src/assets/images/login_farm_sunrise_1797935366643.jpg';

interface LoginScreenProps {
  onRoleEnter: (role: UserRole, meta: { displayName: string; email: string; isPreview: boolean }) => void;
}

const ROLE_ICONS: Record<UserRole, React.ReactNode> = {
  farmer: <Leaf className="w-5 h-5" />,
  transporter: <Truck className="w-5 h-5" />,
  cold_storage: <Snowflake className="w-5 h-5" />,
  admin: <ShieldCheck className="w-5 h-5" />,
};

export const LoginScreen: React.FC<LoginScreenProps> = ({ onRoleEnter }) => {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [requestedRole, setRequestedRole] = useState<UserRole>('farmer');
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [needsEmailProviderSetup, setNeedsEmailProviderSetup] = useState(false);

  const ensureUserProfile = async (
    uid: string,
    userEmail: string,
    name: string,
    desiredRole: UserRole,
    emailVerified: boolean
  ): Promise<UserRole> => {
    const ref = doc(db, 'users', uid);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        if (data?.role && ['farmer', 'transporter', 'cold_storage', 'admin'].includes(data.role)) {
          return data.role as UserRole;
        }
      }
      const assignedRole: UserRole =
        emailVerified && userEmail.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
          ? 'admin'
          : 'farmer';
      await setDoc(ref, {
        uid,
        email: userEmail,
        displayName: name || userEmail.split('@')[0] || 'Farmer',
        role: assignedRole,
        requestedRole: desiredRole,
        location: 'Hyderabad, Telangana',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return assignedRole;
    } catch {
      return emailVerified && userEmail.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
        ? 'admin'
        : 'farmer';
    }
  };

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      setNeedsEmailProviderSetup(true);
      return 'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method, or use Google Sign-In / Quick Role Access below.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'Incorrect email or password. Double-check your credentials or reset your password.';
    }
    if (code === 'auth/user-not-found') {
      return 'No account found for that email. Switch to Register to create a verified account.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'That email is already registered. Switch to Sign In to continue.';
    }
    if (code === 'auth/weak-password') {
      return 'Please choose a password with at least 6 characters.';
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google sign-in popup was closed before finishing.';
    }
    return 'Sign-in could not be completed. Please try again.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setNeedsEmailProviderSetup(false);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const displayName = fullName.trim() || email.trim().split('@')[0];
        await updateProfile(cred.user, { displayName });
        await sendEmailVerification(cred.user);
        const assignedRole = await ensureUserProfile(
          cred.user.uid,
          cred.user.email || email.trim(),
          displayName,
          requestedRole,
          cred.user.emailVerified
        );
        setInfoMsg(
          `Verification link sent to ${cred.user.email}. Signing you in with ${ROLE_DEFINITIONS[assignedRole].label} access (role upgrades require Admin approval).`
        );
        onRoleEnter(assignedRole, {
          displayName,
          email: cred.user.email || email.trim(),
          isPreview: false,
        });
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const displayName = cred.user.displayName || email.trim().split('@')[0];
        const assignedRole = await ensureUserProfile(
          cred.user.uid,
          cred.user.email || email.trim(),
          displayName,
          requestedRole,
          cred.user.emailVerified
        );
        onRoleEnter(assignedRole, {
          displayName,
          email: cred.user.email || email.trim(),
          isPreview: false,
        });
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const displayName = cred.user.displayName || 'Vasavi Patlori';
      const userEmail = cred.user.email || '';
      const assignedRole = await ensureUserProfile(
        cred.user.uid,
        userEmail,
        displayName,
        requestedRole,
        cred.user.emailVerified
      );
      onRoleEnter(assignedRole, {
        displayName,
        email: userEmail,
        isPreview: false,
      });
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim()) {
      setErrorMsg('Enter your email address first to receive a password reset link.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMsg(`Password reset link sent to ${email.trim()}. Check your inbox.`);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex flex-col justify-between">
      {/* Lush sunrise Telangana farm background */}
      <div className="absolute inset-0">
        <img
          src={LOGIN_BG}
          alt="Sunrise vegetable farmland in Telangana"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#F0F7F4]/88 via-[#E8F5EE]/55 to-[#1B5E20]/50" />
      </div>

      {/* Main Split Frosted Glass Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
        <div className="w-full max-w-5xl space-y-6">
          <div className="glass-card-strong rounded-3xl overflow-hidden grid lg:grid-cols-12 items-stretch">
            {/* Left Brand Showcase */}
            <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between bg-gradient-to-br from-white/75 via-[#F0F7F4]/65 to-[#D9EFE2]/65 border-b lg:border-b-0 lg:border-r border-white/60">
              <div className="space-y-6">
                <MandiPulseLogo />
                <div className="space-y-3 pt-2">
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                    Every Harvest Deserves Maximum Value.
                  </h1>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                    Smart Agriculture · Cold-Chain Monitoring · Market Optimization
                  </p>
                </div>
              </div>

              <div className="pt-8 space-y-3 text-xs text-slate-700">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                  <span>Verified email authentication with role-isolated dashboards</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                  <span>Real-time Hyderabad mandi & cold-storage optimization across 12 crops</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                  <span>Multilingual AI Advisor in English, తెలుగు, and हिन्दी</span>
                </div>
              </div>
            </div>

            {/* Right Auth Form */}
            <div className="lg:col-span-7 p-7 sm:p-10 bg-white/80">
              {/* Sign In / Register segmented toggle */}
              <div className="flex items-center p-1 bg-slate-100/90 rounded-xl mb-6 max-w-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    mode === 'signin'
                      ? 'bg-white text-[#1B5E20] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-white text-[#1B5E20] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Register
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Vasavi Patlori"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white/95 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:border-[#2E7D32]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Requested Role
                      </label>
                      <select
                        value={requestedRole}
                        onChange={(e) => setRequestedRole(e.target.value as UserRole)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white/95 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:border-[#2E7D32]"
                      >
                        <option value="farmer">Farmer (default)</option>
                        <option value="transporter">Transporter (admin approval)</option>
                        <option value="cold_storage">Cold Storage (admin approval)</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      autoComplete="email"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white/95 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:border-[#2E7D32]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white/95 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:border-[#2E7D32]"
                    />
                  </div>
                </div>

                {mode === 'signin' && (
                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#1B5E20]"
                      />
                      Remember me
                    </label>
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="font-semibold text-[#1B5E20] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}

                {errorMsg && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                    <div className="space-y-1">
                      <p>{errorMsg}</p>
                      {needsEmailProviderSetup && (
                        <a
                          href="https://console.firebase.google.com/project/alert-sweep-dq7xb/authentication/providers"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-red-700 underline"
                        >
                          Open Firebase Sign-in Providers
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {infoMsg && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    <span>{infoMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 px-4 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {busy
                    ? 'Verifying...'
                    : mode === 'signin'
                      ? 'Sign In'
                      : 'Create Verified Account'}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogleSignIn}
                  className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </button>
              </form>
            </div>
          </div>

          {/* Screen 15: Multi-Role Quick Access Selector */}
          <div className="glass-card-strong rounded-3xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Quick-Login Role Preview
                </h2>
                <p className="text-xs text-slate-600">
                  Each role sees only need-to-know operational screens and data fields.
                </p>
              </div>
              <span className="text-xs font-medium text-[#1B5E20] whitespace-nowrap">
                Together for a Smarter Agricultural Future
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(['farmer', 'transporter', 'cold_storage', 'admin'] as UserRole[]).map((roleKey) => {
                const role = ROLE_DEFINITIONS[roleKey];
                return (
                  <button
                    key={roleKey}
                    type="button"
                    onClick={() =>
                      onRoleEnter(roleKey, {
                        displayName: `${role.label} Preview`,
                        email: '',
                        isPreview: true,
                      })
                    }
                    className={`group text-left p-4 rounded-2xl border transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${role.accentBg}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className={`w-9 h-9 rounded-xl bg-white/90 flex items-center justify-center shadow-xs ${role.accentText}`}>
                        {ROLE_ICONS[roleKey]}
                      </div>
                      <ArrowRight className={`w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all ${role.accentText}`} />
                    </div>
                    <div className="font-display font-bold text-slate-900 text-sm">{role.label}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{role.tagline}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
