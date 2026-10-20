import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import LandingPage from './components/LandingPage';
import LiveGatewaySandbox from './components/LiveGatewaySandbox';
import GovernanceAnalytics from './components/GovernanceAnalytics';
import PolicyConfigurator from './components/PolicyConfigurator';
import AuditLogsView from './components/AuditLogsView';
import ApiIntegrationGuide from './components/ApiIntegrationGuide';
import SecurityCenter from './components/SecurityCenter';
import UserProfileView from './components/UserProfileView';
import UserRuleBookView from './components/UserRuleBookView';
import OwaspComplianceReport from './components/OwaspComplianceReport';
import AuthModal from './components/AuthModal';
import { useSessionState } from './utils/session';

export default function App() {
  const [activeTab, setActiveTab] = useSessionState('active_tab', 'overview');
  const [geminiKey, setGeminiKey] = useSessionState('gemini_key', '');
  const [currentUser, setCurrentUser] = useSessionState('current_user', null);
  const [showDirectAuth, setShowDirectAuth] = useState(false);
  const [authDirectMode, setAuthDirectMode] = useState('login');

  const openAuth = (mode = 'login') => {
    setAuthDirectMode(mode);
    setShowDirectAuth(true);
  };

  // Strict Authentication Validation: Account must have an authentic JWT token
  const isAuthenticated = Boolean(currentUser && currentUser.token && currentUser.id);
  const userRole = isAuthenticated ? (currentUser.role || 'USER').toUpperCase() : 'GUEST';
  const isNormalUser = isAuthenticated && userRole === 'USER';
  const isAdmin = isAuthenticated && userRole === 'ADMIN';

  // Auto-clean stale placeholder users with no token from previous session state
  useEffect(() => {
    if (currentUser && !currentUser.token) {
      setCurrentUser(null);
    }
  }, [currentUser, setCurrentUser]);

  // STRICT RULE 1: If NO account is logged in, ONLY 'overview' and 'sandbox' (Try Sandbox) can be accessed
  useEffect(() => {
    if (!isAuthenticated && activeTab !== 'overview' && activeTab !== 'sandbox') {
      setActiveTab('overview');
    }
  }, [isAuthenticated, activeTab, setActiveTab]);

  // STRICT RULE 2: If an account IS logged in, 'overview' is strictly NOT accessible (redirect directly to audit logs ledger tab)
  useEffect(() => {
    if (isAuthenticated && activeTab === 'overview') {
      setActiveTab('audit');
    }
  }, [isAuthenticated, activeTab, setActiveTab]);

  // Enforce Least Privilege: Redirect normal users away from restricted administrative and compliance tabs
  useEffect(() => {
    if (isNormalUser && (activeTab === 'policies' || activeTab === 'security' || activeTab === 'analytics' || activeTab === 'owasp')) {
      setActiveTab('audit');
    }
  }, [activeTab, isNormalUser, setActiveTab]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0E17] text-slate-100 font-sans">
      {/* Top Header Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        geminiKey={geminiKey}
        setGeminiKey={setGeminiKey}
        currentUser={currentUser}
        onUserChange={setCurrentUser}
        onOpenAuth={openAuth}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* 1. Project Overview & CIA Triad Architecture Landing Page (Visitors Only - Hidden After Login) */}
        {activeTab === 'overview' && !isAuthenticated && (
          <LandingPage
            onLaunchSandbox={(tab = 'sandbox') => setActiveTab(tab)}
            onOpenAuth={openAuth}
            currentUser={currentUser}
          />
        )}

        {/* 2. Interactive AI Gateway & Threat Intercept Sandbox (Try Sandbox for visitors, Full Sandbox for users) */}
        {activeTab === 'sandbox' && (
          <LiveGatewaySandbox geminiKey={geminiKey} currentUser={currentUser} />
        )}

        {/* 3. Personal Ledger (for normal users) or Master Compliance Ledger (for privileged roles) */}
        {activeTab === 'audit' && isAuthenticated && (
          <AuditLogsView currentUser={currentUser} />
        )}

        {/* 4. Normal Account Trust Profile & Data Sovereignty (Clear Ledger) */}
        {activeTab === 'profile' && isAuthenticated && (
          <UserProfileView
            currentUser={currentUser}
            onSwitchToSandbox={() => setActiveTab('sandbox')}
          />
        )}

        {/* 5. Policy Configurator & Guardrails Tuning (Restricted to Privileged Roles) */}
        {activeTab === 'policies' && isAuthenticated && !isNormalUser && (
          <PolicyConfigurator currentUser={currentUser} />
        )}

        {/* 6. Cybersecurity & RBAC Master Center (Restricted to Privileged Roles) */}
        {activeTab === 'security' && isAuthenticated && !isNormalUser && (
          <SecurityCenter currentUser={currentUser} onUserChange={setCurrentUser} />
        )}

        {/* 7. Governance Analytics & Visual Breakdown (Admin Only) */}
        {activeTab === 'analytics' && isAuthenticated && isAdmin && (
          <GovernanceAnalytics currentUser={currentUser} />
        )}

        {/* 8. API Integration Guide & OpenAI SDK Proxy (Authenticated Users) */}
        {activeTab === 'integration' && isAuthenticated && (
          <ApiIntegrationGuide currentUser={currentUser} />
        )}

        {/* 9. Account Rule Book & 7-Layer Policy Ledger (Authenticated Users) */}
        {activeTab === 'rules' && isAuthenticated && (
          <UserRuleBookView currentUser={currentUser} />
        )}

        {/* 10. OWASP Top 10 Security & AI Governance Compliance Center (Compliance Accounts Only) */}
        {activeTab === 'owasp' && isAuthenticated && !isNormalUser && (
          <OwaspComplianceReport currentUser={currentUser} />
        )}
      </main>

      {/* Global Direct Auth Modal Trigger (from Landing Page buttons) */}
      <AuthModal
        isOpen={showDirectAuth}
        initialMode={authDirectMode}
        onClose={() => setShowDirectAuth(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          setActiveTab('audit');
        }}
        currentRole={currentUser?.role}
      />

      {/* Professional Footer */}
      <footer className="border-t border-slate-900 bg-[#070A10] py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span className="font-semibold text-slate-400">AI Trust & Governance Gateway (ATGG)</span>
            <span className="text-slate-600">•</span>
            <span>Zero-Trust CIA Triad Architecture</span>
          </div>
          <div className="text-slate-500">
            SOC2 Type II Ready • NIST AI RMF 1.0 • OWASP LLM Top 10 • Compatible with ChatGPT, Gemini, Claude, Llama
          </div>
        </div>
      </footer>
    </div>
  );
}
