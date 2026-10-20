import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldCheck,
  Activity,
  Key,
  Sliders,
  Terminal,
  RotateCcw,
  CheckCircle,
  User,
  LogIn,
  LogOut,
  UserPlus,
  Layers,
  Lock,
  BarChart3,
  BookOpen,
  FileText,
  X
} from 'lucide-react';
import { clearAllSessionState } from '../utils/session';
import AuthModal from './AuthModal';

export default function Navbar({
  activeTab,
  setActiveTab,
  geminiKey,
  setGeminiKey,
  currentUser,
  onUserChange,
  onOpenAuth
}) {
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState('login');
  const [keyInput, setKeyInput] = useState(geminiKey || '');

  useEffect(() => {
    setKeyInput(geminiKey || '');
  }, [geminiKey]);

  const handleSaveKey = () => {
    setGeminiKey(keyInput);
    setShowKeyModal(false);
  };

  const handleResetSession = () => {
    if (window.confirm('Reset session state back to defaults? Note: Audit logs in the database will be preserved.')) {
      clearAllSessionState();
      window.location.reload();
    }
  };

  const handleSignOut = () => {
    try {
      localStorage.removeItem('atgg_auth_token');
      localStorage.removeItem('atgg_jwt_token');
      localStorage.removeItem('atgg_session_current_user');
    } catch (e) {}
    if (onUserChange) {
      onUserChange(null);
    }
    setActiveTab('overview');
  };

  const handleOpenAuth = (mode = 'login') => {
    if (onOpenAuth) {
      onOpenAuth(mode);
    } else {
      setAuthInitialMode(mode);
      setShowAuthModal(true);
    }
  };

  // STRICT AUTHENTICATION CHECK: Must have both valid object and JWT token
  const isAuthenticated = Boolean(currentUser && currentUser.token && currentUser.id);
  const userRole = isAuthenticated ? (currentUser.role || 'USER').toUpperCase() : 'GUEST';
  const isAdmin = isAuthenticated && userRole === 'ADMIN';
  const isAuditor = isAuthenticated && userRole === 'AUDITOR';
  const isAnalyst = isAuthenticated && userRole === 'SECURITY_ANALYST';
  const isPrivileged = isAuthenticated && (isAdmin || isAuditor || isAnalyst);
  const isNormalUser = isAuthenticated && !isPrivileged;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#0B0F19]/90 backdrop-blur-xl shadow-lg shadow-black/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3 sm:gap-4">
          
          {/* 1. Brand & Architecture Title */}
          <div
            className="flex items-center space-x-3 cursor-pointer select-none group shrink-0"
            onClick={() => setActiveTab(isAuthenticated ? 'audit' : 'overview')}
            title={isAuthenticated ? 'Go to Audit Logs Ledger' : 'Go to Overview'}
          >
            <div className="p-2 bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-500 rounded-xl shadow-md shadow-indigo-500/25 ring-1 ring-white/10 group-hover:scale-105 transition-all duration-200">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-base sm:text-lg bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-indigo-200 font-display tracking-tight">
                  ATGG GATEWAY
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 rounded-full">
                  CIA Protected
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium">AI Trust & Governance Platform</p>
            </div>
          </div>

          {/* 2. Navigation Pill Bar (Modern Glass Container with Balanced Spacing) */}
          <nav className="flex items-center min-w-0">
            <div className="bg-slate-900/70 border border-slate-800/80 p-1 rounded-2xl flex items-center gap-1 shadow-inner backdrop-blur-md overflow-x-auto scrollbar-none max-w-full">
              {/* 2A. GUEST / UNLOGGED-IN VIEW: STRICTLY ONLY Overview & Try Sandbox */}
              {!isAuthenticated ? (
                <>
                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      activeTab === 'overview'
                        ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Overview</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('sandbox')}
                    className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      activeTab === 'sandbox'
                        ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Try Sandbox</span>
                  </button>
                </>
              ) : (
                /* 2B. AUTHENTICATED USERS: STRICTLY SHOW ONLY ROLE-PERMITTED TABS */
                <>
                  {/* NORMAL ACCOUNT (USER / DEVELOPER) */}
                  {isNormalUser && (
                    <>
                      {/* Priority Tab 1: Audit Logs Ledger (Landing Destination) */}
                      <button
                        onClick={() => setActiveTab('audit')}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                          activeTab === 'audit'
                            ? 'bg-gradient-to-r from-emerald-600/30 to-indigo-600/25 text-white border border-emerald-500/40 shadow-sm shadow-emerald-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                        title="Your personal cryptographically sealed prompt ledger"
                      >
                        <FileText className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Audit Ledger</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('sandbox')}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                          activeTab === 'sandbox'
                            ? 'bg-gradient-to-r from-indigo-600/30 to-cyan-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                      >
                        <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Sandbox</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('rules')}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                          activeTab === 'rules'
                            ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                        <span>Rule Book</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('profile')}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                          activeTab === 'profile'
                            ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                      >
                        <User className="w-3.5 h-3.5 text-blue-400" />
                        <span>Trust Profile</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('integration')}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                          activeTab === 'integration'
                            ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                      >
                        <Terminal className="w-3.5 h-3.5 text-purple-400" />
                        <span className="hidden sm:inline">API Proxy Docs</span>
                      </button>
                    </>
                  )}

                  {/* PRIVILEGED ACCOUNTS: Compliance Auditor, Security Analyst, Admin */}
                  {isPrivileged && (
                    <>
                      {/* Priority Tab 1: Master Immutable Audit Ledger */}
                      <button
                        onClick={() => setActiveTab('audit')}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                          activeTab === 'audit'
                            ? 'bg-gradient-to-r from-emerald-600/30 to-indigo-600/25 text-white border border-emerald-500/40 shadow-sm shadow-emerald-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                      >
                        <Activity className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Audit Ledger</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('sandbox')}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                          activeTab === 'sandbox'
                            ? 'bg-gradient-to-r from-indigo-600/30 to-cyan-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                      >
                        <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Sandbox</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('policies')}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                          activeTab === 'policies'
                            ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                      >
                        <Sliders className="w-3.5 h-3.5 text-amber-400" />
                        <span>Guardrails</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('rules')}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                          activeTab === 'rules'
                            ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Rule Book</span>
                      </button>

                      {(isAdmin || isAnalyst) && (
                        <button
                          onClick={() => setActiveTab('security')}
                          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                            activeTab === 'security'
                              ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                          <span className="hidden md:inline">Cybersecurity & RBAC</span>
                          <span className="md:hidden">RBAC</span>
                        </button>
                      )}

                      {isAdmin && (
                        <button
                          onClick={() => setActiveTab('analytics')}
                          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                            activeTab === 'analytics'
                              ? 'bg-gradient-to-r from-indigo-600/30 to-cyan-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                          }`}
                        >
                          <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="hidden md:inline">Analytics</span>
                        </button>
                      )}

                      <button
                        onClick={() => setActiveTab('owasp')}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                          activeTab === 'owasp'
                            ? 'bg-gradient-to-r from-emerald-600/30 to-indigo-600/25 text-white border border-emerald-500/40 shadow-sm shadow-emerald-500/10 font-bold'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                      >
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="hidden md:inline">OWASP Top 10</span>
                        <span className="md:hidden">OWASP</span>
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          </nav>

          {/* 3. Right Action Controls: Modern, balanced spacing and high-contrast aesthetics */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            {!isAuthenticated ? (
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => handleOpenAuth('login')}
                  className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 hover:text-white border border-slate-700/80 shadow-sm transition-all hover:border-slate-600 active:scale-95"
                >
                  <LogIn className="w-3.5 h-3.5 text-slate-400" />
                  <span>Sign In</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenAuth('signup')}
                  className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-md shadow-indigo-600/25 hover:shadow-indigo-500/35 transition-all active:scale-95"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create Account</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2 sm:space-x-2.5">
                {/* Account Profile Badge */}
                <button
                  type="button"
                  onClick={() => setActiveTab(isNormalUser ? 'profile' : 'security')}
                  className="flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900/80 hover:bg-slate-800/80 text-slate-200 border border-indigo-500/30 hover:border-indigo-500/50 transition shadow-sm group"
                  title="View account profile"
                >
                  <div className="w-5 h-5 rounded-lg bg-gradient-to-tr from-indigo-500 via-purple-500 to-cyan-400 text-white flex items-center justify-center text-[10px] font-black shadow-sm group-hover:scale-105 transition-transform">
                    {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="text-left hidden md:block">
                    <div className="text-[11px] font-bold text-white truncate max-w-[90px] leading-tight">
                      {currentUser?.name ? currentUser.name.split(' ')[0] : 'Account'}
                    </div>
                    <div className={`text-[9px] font-mono font-bold leading-tight ${
                      isAdmin ? 'text-purple-400' :
                      isAuditor ? 'text-emerald-400' :
                      isAnalyst ? 'text-cyan-400' : 'text-indigo-400'
                    }`}>
                      {currentUser?.role || 'USER'}
                    </div>
                  </div>
                </button>

                {/* Set API Button */}
                <button
                  type="button"
                  onClick={() => setShowKeyModal(true)}
                  className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition shadow-sm ${
                    geminiKey
                      ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-900/40'
                      : 'bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700 hover:border-slate-600'
                  }`}
                  title={geminiKey ? "Model API is active & configured" : "Configure Model API Key"}
                >
                  <Key className={`w-3.5 h-3.5 ${geminiKey ? 'text-emerald-400' : 'text-amber-400'}`} />
                  <span className="hidden sm:inline">{geminiKey ? 'API Active' : 'Set API'}</span>
                  {geminiKey && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
                </button>

                {/* Reset Session Button */}
                <button
                  type="button"
                  onClick={handleResetSession}
                  className="hidden lg:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800/60 hover:bg-slate-700/80 text-slate-300 hover:text-white border border-slate-700/60 transition"
                  title="Reset session state back to defaults (audit logs in DB preserved)"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                  <span>Reset</span>
                </button>

                {/* Dedicated Logout Button */}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 hover:text-white border border-rose-500/40 hover:border-rose-400 shadow-sm transition-all duration-150 active:scale-95 group font-bold text-xs"
                  title="Logout from session"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-400 group-hover:text-white transition-colors" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Set API Key Config Modal - Mounted via Portal to document.body to prevent clipping */}
      {showKeyModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-150"
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowKeyModal(false);
          }}
        >
          <div className="glass-panel p-6 rounded-2xl max-w-md w-full border border-slate-700 bg-slate-900 shadow-2xl relative my-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 bg-amber-500/20 text-amber-400 rounded-lg border border-amber-500/30">
                  <Key className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-white">Set Model API Key</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              Enter your Google Gemini or custom model provider API key for real-time Dual-Perspective AI Arbiter scoring and proxy dispatch. The key is securely preserved in your local session.
            </p>
            <input
              type="password"
              placeholder="AIzaSy..."
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 mb-4"
            />
            <div className="flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveKey}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/30 transition"
              >
                Save API
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Fallback AuthModal (if used standalone without App.jsx onOpenAuth) */}
      {!onOpenAuth && (
        <AuthModal
          isOpen={showAuthModal}
          initialMode={authInitialMode}
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={(user) => {
            if (onUserChange) onUserChange(user);
            setActiveTab('audit');
          }}
          currentRole={currentUser?.role}
        />
      )}
    </header>
  );
}
