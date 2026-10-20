import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Lock,
  Mail,
  User,
  Shield,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  X,
  LogIn,
  UserPlus,
  ArrowRight,
  Sparkles,
  Check,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

export default function AuthModal({ isOpen, onClose, onAuthSuccess, currentRole, initialMode = 'login' }) {
  const [authMode, setAuthMode] = useState(initialMode || 'login');

  useEffect(() => {
    if (initialMode) setAuthMode(initialMode);
  }, [initialMode, isOpen]);

  const clearForm = () => {
    setSignInEmail('');
    setSignInPassword('');
    setSignUpName('');
    setSignUpEmail('');
    setSignUpPassword('');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleClose = () => {
    clearForm();
    onClose();
  };

  // Close on Escape Key Press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Clear inputs when modal is closed
  useEffect(() => {
    if (!isOpen) {
      clearForm();
    }
  }, [isOpen]);

  // Sign In State
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');

  // Sign Up State
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpRole, setSignUpRole] = useState('USER');
  const [signUpDept, setSignUpDept] = useState('Product Engineering');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!isOpen) return null;

  // Strict Email Validation Helper
  const isValidEmail = (email) => {
    return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim());
  };

  // Password Complexity Evaluator (OWASP A07 Compliance)
  const validatePasswordComplexity = (pwd) => {
    return {
      length: (pwd || '').length >= 8,
      uppercase: /[A-Z]/.test(pwd || ''),
      lowercase: /[a-z]/.test(pwd || ''),
      number: /[0-9]/.test(pwd || ''),
      special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd || '')
    };
  };

  const pwdCriteria = validatePasswordComplexity(signUpPassword);
  const pwdScore = Object.values(pwdCriteria).filter(Boolean).length;
  const isPasswordStrong = pwdScore === 5;

  const appendDomain = (currentVal, setter, domain = '@gmail.com') => {
    const trimmed = (currentVal || '').trim();
    if (!trimmed) {
      setter(domain);
      return;
    }
    if (trimmed.includes('@')) {
      const prefix = trimmed.split('@')[0];
      setter(`${prefix}${domain}`);
    } else {
      setter(`${trimmed}${domain}`);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: signInEmail, password: signInPassword })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        if (data.token) {
          try {
            localStorage.setItem('atgg_auth_token', data.token);
            localStorage.setItem('atgg_jwt_token', data.token);
          } catch (e) {}
        }
        setSuccessMessage(`Welcome back, ${data.user.name}!`);
        // Immediately wipe all text bars and sensitive state upon successful verification
        setSignInEmail('');
        setSignInPassword('');
        setSignUpName('');
        setSignUpEmail('');
        setSignUpPassword('');
        setTimeout(() => {
          onAuthSuccess({ ...data.user, token: data.token });
          handleClose();
        }, 700);
      } else {
        setErrorMessage(data.message || data.error || 'Authentication failed. Please verify credentials.');
      }
    } catch (err) {
      setErrorMessage('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    // Pre-flight validation
    if (!isValidEmail(signUpEmail)) {
      setErrorMessage('Please enter a valid email format (e.g. user@gmail.com).');
      return;
    }

    if (!isPasswordStrong) {
      setErrorMessage('Cannot create account: Password must satisfy all 5 enterprise complexity rules.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: signUpName,
          email: signUpEmail,
          password: signUpPassword,
          role: signUpRole,
          department: signUpDept
        })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        if (data.token) {
          try {
            localStorage.setItem('atgg_auth_token', data.token);
            localStorage.setItem('atgg_jwt_token', data.token);
          } catch (e) {}
        }
        setSuccessMessage(`Account created successfully! Logged in as ${data.user.name}.`);
        // Immediately wipe all text bars and sensitive state upon successful registration
        setSignInEmail('');
        setSignInPassword('');
        setSignUpName('');
        setSignUpEmail('');
        setSignUpPassword('');
        setTimeout(() => {
          onAuthSuccess({ ...data.user, token: data.token });
          handleClose();
        }, 900);
      } else {
        setErrorMessage(data.message || data.error || 'Registration failed.');
      }
    } catch (err) {
      setErrorMessage('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] overflow-y-auto bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="glass-panel rounded-2xl max-w-lg w-full border border-slate-700 bg-slate-900 shadow-2xl relative flex flex-col max-h-[92vh] overflow-hidden my-auto">
        {/* Sticky Fixed Header with Title and Prominent Close Button */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/95 backdrop-blur-sm sticky top-0 z-10 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-500 rounded-xl shadow-md text-white">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white font-display">
                {authMode === 'login' ? 'Sign In to ATGG Gateway' : 'Create Individual Account'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {authMode === 'login' ? 'Zero-Trust CIA Protected Access' : 'Isolated Rule Ledger & Fresh Trust Baseline'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex items-center space-x-1 px-2.5 py-1.5 text-slate-400 hover:text-white transition rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 shadow-sm"
            title="Close modal (Esc)"
          >
            <X className="w-4 h-4" />
            <span className="text-[10px] font-mono text-slate-400 uppercase">Esc</span>
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {/* Tab Switcher */}
          <div className="flex rounded-xl bg-slate-800/80 p-1 border border-slate-700/80">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setErrorMessage(''); }}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2 text-xs font-bold rounded-lg transition-all ${
                authMode === 'login'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('signup'); setErrorMessage(''); }}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2 text-xs font-bold rounded-lg transition-all ${
                authMode === 'signup'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
          </div>

          {/* Feedback Messages */}
          {errorMessage && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-300 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{errorMessage}</div>
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-300 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="flex-1 font-semibold">{successMessage}</div>
            </div>
          )}

          {/* SIGN IN FORM */}
          {authMode === 'login' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-300">Email Address</label>
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[10px] text-slate-400">Quick append:</span>
                    <button
                      type="button"
                      onClick={() => appendDomain(signInEmail, setSignInEmail, '@gmail.com')}
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 transition"
                    >
                      @gmail.com
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    placeholder="name@gmail.com"
                    value={signInEmail}
                    onChange={(e) => setSignInEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Account Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your password"
                    value={signInPassword}
                    onChange={(e) => setSignInPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 transition flex items-center justify-center space-x-2"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* SIGN UP FORM WITH STRICT EMAIL & STRONG PASSWORD ENFORCEMENT */}
          {authMode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Full Legal Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alex Mercer"
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-300">Email Address</label>
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[10px] text-slate-400">Ensure Gmail:</span>
                    <button
                      type="button"
                      onClick={() => appendDomain(signUpEmail, setSignUpEmail, '@gmail.com')}
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 transition flex items-center space-x-1"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-indigo-400" />
                      <span>@gmail.com</span>
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    placeholder="username@gmail.com"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                {signUpEmail && !isValidEmail(signUpEmail) && (
                  <p className="text-[10px] text-amber-400 mt-1 flex items-center space-x-1">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span>Please enter a complete valid email (e.g. username@gmail.com)</span>
                  </p>
                )}
              </div>

              {/* Password Input with Real-Time Strength Meter */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Create Secure Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Must meet all 5 complexity rules"
                    value={signUpPassword}
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password Strength Meter & Interactive Checklist */}
                {signUpPassword && (
                  <div className="mt-2.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 font-medium">Password Strength:</span>
                      <span
                        className={`font-bold ${
                          isPasswordStrong
                            ? 'text-emerald-400'
                            : pwdScore >= 3
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {isPasswordStrong
                          ? 'Enterprise Strong (Approved)'
                          : pwdScore >= 3
                          ? 'Moderate (Not Strong Enough)'
                          : 'Too Weak (Creation Blocked)'}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isPasswordStrong
                            ? 'bg-emerald-500 w-full'
                            : pwdScore >= 3
                            ? 'bg-amber-500 w-3/5'
                            : 'bg-rose-500 w-1/5'
                        }`}
                      />
                    </div>

                    {/* Checklist Requirements */}
                    <div className="grid grid-cols-2 gap-1.5 pt-1 text-[10px]">
                      <div className={`flex items-center space-x-1 ${pwdCriteria.length ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                        {pwdCriteria.length ? <Check className="w-3 h-3 text-emerald-400" /> : <span className="w-3 h-3 text-center">•</span>}
                        <span>8+ Characters</span>
                      </div>
                      <div className={`flex items-center space-x-1 ${pwdCriteria.uppercase ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                        {pwdCriteria.uppercase ? <Check className="w-3 h-3 text-emerald-400" /> : <span className="w-3 h-3 text-center">•</span>}
                        <span>Uppercase (A-Z)</span>
                      </div>
                      <div className={`flex items-center space-x-1 ${pwdCriteria.lowercase ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                        {pwdCriteria.lowercase ? <Check className="w-3 h-3 text-emerald-400" /> : <span className="w-3 h-3 text-center">•</span>}
                        <span>Lowercase (a-z)</span>
                      </div>
                      <div className={`flex items-center space-x-1 ${pwdCriteria.number ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                        {pwdCriteria.number ? <Check className="w-3 h-3 text-emerald-400" /> : <span className="w-3 h-3 text-center">•</span>}
                        <span>Numeric Digit (0-9)</span>
                      </div>
                      <div className={`flex items-center space-x-1 col-span-2 ${pwdCriteria.special ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                        {pwdCriteria.special ? <Check className="w-3 h-3 text-emerald-400" /> : <span className="w-3 h-3 text-center">•</span>}
                        <span>Special Symbol (!@#$%^&*...)</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Department</label>
                  <input
                    type="text"
                    required
                    placeholder="Engineering"
                    value={signUpDept}
                    onChange={(e) => setSignUpDept(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Account Role</label>
                  <select
                    value={signUpRole}
                    onChange={(e) => setSignUpRole(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500 font-bold"
                  >
                    <option value="USER">USER (Standard Account)</option>
                    <option value="DEVELOPER">DEVELOPER (ML Sandbox)</option>
                  </select>
                </div>
              </div>

              {/* Security Policy Badge */}
              <div className="p-3 bg-slate-800/60 border border-slate-700/60 rounded-xl text-[11px] text-slate-400 space-y-1">
                <div className="flex items-center space-x-1.5 text-emerald-400 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Personal Rule Book & Clean Slate:</span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Account is granted an individual Rule Ledger and fresh 100/100 baseline trust score.
                </p>
              </div>

              {/* Enforcement Notice if Password is Not Strong */}
              {signUpPassword && !isPasswordStrong && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Account creation blocked until all 5 password rules are satisfied.</span>
                </div>
              )}

              {/* Complete Sign Up Button - DISABLED IF PASSWORD NOT STRONG ENOUGH */}
              <button
                type="submit"
                disabled={loading || !isPasswordStrong || !isValidEmail(signUpEmail) || !signUpName}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 transition flex items-center justify-center space-x-2"
              >
                <span>{loading ? 'Creating Account...' : isPasswordStrong ? 'Complete Secure Sign Up' : 'Password Too Weak to Create'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
