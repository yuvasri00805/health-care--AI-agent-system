import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Pill,
  Hospital,
  FileText,
  Syringe,
  Bot,
  Users,
  PhoneCall,
  Mic,
  Bell,
  Menu,
  X,
  Volume2,
  Square,
  HeartPulse,
  Check,
} from 'lucide-react';
import type {
  HealthcareAppState,
  Language,
  ReminderCategory,
} from './shared/types.ts';
import { getUiText } from './i18n/translations.ts';
import { speakHealthcareMessage, stopAllVoice } from './utils/speech.ts';
import { DashboardView } from './components/DashboardView.tsx';
import { ElderlyCareView } from './components/ElderlyCareView.tsx';
import { HospitalView } from './components/HospitalView.tsx';
import { MedicalReportsView } from './components/MedicalReportsView.tsx';
import { VaccinationsView } from './components/VaccinationsView.tsx';
import { AgentWorkflowView } from './components/AgentWorkflowView.tsx';
import { CaregiverView } from './components/CaregiverView.tsx';
import { EmergencyModal } from './components/EmergencyModal.tsx';
import { VoiceAssistantDrawer } from './components/VoiceAssistantDrawer.tsx';

type ActiveTab =
  | 'dashboard'
  | 'elderly-care'
  | 'hospital'
  | 'reports'
  | 'vaccinations'
  | 'agents'
  | 'caregiver';

export default function App() {
  const [state, setState] = useState<HealthcareAppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [lang, setLang] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [voiceDrawerOpen, setVoiceDrawerOpen] = useState(false);
  const [notifCenterOpen, setNotifCenterOpen] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [workflowError, setWorkflowError] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenCaption, setSpokenCaption] = useState('');

  const t = getUiText(lang);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 4500);
  };

  const fetchState = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Unable to load patient care records.');
      const data = (await res.json()) as HealthcareAppState;
      setState(data);
      setLoadError('');
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Failed to connect to server.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchState();
    return () => {
      stopAllVoice();
    };
  }, []);

  const handleSpeak = (text: string) => {
    setSpokenCaption(text);
    void speakHealthcareMessage(text, lang, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleStopSpeaking = () => {
    stopAllVoice();
    setIsSpeaking(false);
  };

  const handleUpdateConsent = async (granted: boolean) => {
    setBusyAction('consent');
    try {
      const res = await fetch('/api/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ granted }),
      });
      if (!res.ok) throw new Error('Failed to update consent.');
      const updated = (await res.json()) as HealthcareAppState;
      setState(updated);
      showToast(
        granted
          ? lang === 'ta'
            ? 'நோயாளி தரவு அனுமதி வழங்கப்பட்டது.'
            : 'Patient data consent granted.'
          : lang === 'ta'
            ? 'AI அணுகல் நிறுத்தப்பட்டது.'
            : 'AI data access paused.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleReminder = async (id: string, completed: boolean) => {
    const res = await fetch(`/api/reminders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    });
    if (res.ok) {
      setState((await res.json()) as HealthcareAppState);
    }
  };

  const handleSpeakReminder = (id: string, text: string) => {
    handleSpeak(text);
    void fetch(`/api/reminders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voiceNotified: true }),
    }).then(async (res) => {
      if (res.ok) {
        setState((await res.json()) as HealthcareAppState);
      }
    });
  };

  const handleAddReminder = async (payload: {
    category: ReminderCategory;
    titleEn: string;
    titleTa: string;
    instructionsEn: string;
    instructionsTa: string;
    date: string;
    time: string;
  }) => {
    const res = await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to add reminder.');
    setState((await res.json()) as HealthcareAppState);
    showToast(lang === 'ta' ? 'நினைவூட்டல் சேர்க்கப்பட்டது.' : 'Reminder saved.');
  };

  const handleDeleteReminder = async (id: string) => {
    const res = await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setState((await res.json()) as HealthcareAppState);
    }
  };

  const handleBookSlot = async (slotId: string, notes: string) => {
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slotId, notes }),
    });
    const data = (await res.json()) as HealthcareAppState & { error?: string };
    if (!res.ok) {
      showToast(data.error || 'Booking failed.');
      return;
    }
    setState(data);
    showToast(
      lang === 'ta'
        ? 'மருத்துவமனை சந்திப்பு பதிவு செய்யப்பட்டது.'
        : 'Hospital appointment booked.'
    );
  };

  const handleAppointmentAction = async (
    id: string,
    action: 'reschedule' | 'cancel' | 'complete' | 'send_reminder',
    newSlotId?: string
  ) => {
    const res = await fetch(`/api/appointments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, newSlotId }),
    });
    const data = (await res.json()) as HealthcareAppState & { error?: string };
    if (!res.ok) {
      showToast(data.error || 'Appointment update failed.');
      return;
    }
    setState(data);
    showToast(
      lang === 'ta' ? 'சந்திப்பு புதுப்பிக்கப்பட்டது.' : 'Appointment updated.'
    );
  };

  const handleUploadReport = async (payload: {
    fileName: string;
    mimeType: string;
    base64Data?: string;
    textContent?: string;
  }) => {
    const res = await fetch('/api/reports/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      state?: HealthcareAppState;
      error?: string;
    };
    if (!res.ok || !data.state) {
      throw new Error(data.error || 'Report analysis failed.');
    }
    setState(data.state);
    showToast(
      lang === 'ta'
        ? 'மருத்துவ அறிக்கை OCR ஆய்வு முடிந்தது.'
        : 'Medical report analyzed via OCR.'
    );
  };

  const handleAddVaccination = async (payload: {
    vaccineNameEn: string;
    vaccineNameTa: string;
    doseLabel: string;
    dueDate: string;
    status: 'completed' | 'upcoming' | 'pending';
    clinic: string;
  }) => {
    const res = await fetch('/api/vaccinations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setState((await res.json()) as HealthcareAppState);
      showToast(
        lang === 'ta' ? 'தடுப்பூசி பதிவு சேர்க்கப்பட்டது.' : 'Vaccination record saved.'
      );
    }
  };

  const handleVaccinationAction = async (
    id: string,
    action: 'complete' | 'send_reminder'
  ) => {
    const res = await fetch(`/api/vaccinations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      setState((await res.json()) as HealthcareAppState);
      showToast(
        lang === 'ta' ? 'தடுப்பூசி நிலை புதுப்பிக்கப்பட்டது.' : 'Vaccination updated.'
      );
    }
  };

  const handleRunAgentWorkflow = async () => {
    setWorkflowError('');
    if (!state?.consent.granted) {
      setWorkflowError(
        lang === 'ta'
          ? 'முதலில் நோயாளி தரவு அனுமதியை வழங்கவும்.'
          : 'Please grant patient data consent before running the AI agent workflow.'
      );
      setActiveTab('agents');
      return;
    }
    setBusyAction('workflow');
    try {
      const res = await fetch('/api/agents/run-workflow', {
        method: 'POST',
      });
      const data = (await res.json()) as HealthcareAppState & { error?: string };
      if (!res.ok) {
        setWorkflowError(data.error || 'Agent coordination failed.');
        return;
      }
      setState(data);
      showToast(
        lang === 'ta'
          ? '4 AI முகவர்களும் ஒருங்கிணைந்த திட்டத்தை உருவாக்கின.'
          : '4 AI agents completed coordinated analysis.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleRespondNotification = async (
    id: string,
    decision: 'approved' | 'declined'
  ) => {
    const res = await fetch(`/api/notifications/${id}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision,
        responderName: state?.patient.caregiverName || 'Family Caregiver',
      }),
    });
    if (res.ok) {
      setState((await res.json()) as HealthcareAppState);
      showToast(
        decision === 'approved'
          ? lang === 'ta'
            ? 'நடவடிக்கை அனுமதிக்கப்பட்டு செயல்படுத்தப்பட்டது.'
            : 'Action approved and executed.'
          : lang === 'ta'
            ? 'நடவடிக்கை நிராகரிக்கப்பட்டது.'
            : 'Action declined.'
      );
    }
  };

  const handleMarkAllRead = async () => {
    const res = await fetch('/api/notifications/mark-all-read', {
      method: 'POST',
    });
    if (res.ok) {
      setState((await res.json()) as HealthcareAppState);
    }
  };

  const handleAddCaregiverNote = async (payload: {
    noteEn: string;
    flaggedForDoctor: boolean;
  }) => {
    const res = await fetch('/api/caregiver/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setState((await res.json()) as HealthcareAppState);
      showToast(
        lang === 'ta' ? 'பராமரிப்பு குறிப்பு சேமிக்கப்பட்டது.' : 'Caregiver note saved.'
      );
    }
  };

  const handleResetDemo = async () => {
    const res = await fetch('/api/reset-demo', { method: 'POST' });
    if (res.ok) {
      setState((await res.json()) as HealthcareAppState);
      showToast(
        lang === 'ta' ? 'மாதிரி தரவு மீட்டமைக்கப்பட்டது.' : 'Sample patient data reset.'
      );
    }
  };

  const speakDailySummary = () => {
    if (!state) return;
    const completed = state.reminders.filter((r) => r.completed).length;
    const total = state.reminders.length;
    const nextAppt = state.appointments.find(
      (a) => a.status === 'scheduled' || a.status === 'rescheduled'
    );
    const nextVac = state.vaccinations.find((v) => v.status !== 'completed');

    const text =
      lang === 'ta'
        ? `வணக்கம் ${state.patient.nameTa}. இன்று ${total} பராமரிப்பு பணிகளில் ${completed} முடிந்துள்ளன. ${
            nextAppt
              ? `அடுத்த மருத்துவ சந்திப்பு ${nextAppt.date} அன்று ${nextAppt.time} மணிக்கு ${nextAppt.doctorName} உடன் உள்ளது.`
              : ''
          } ${
            nextVac
              ? `அடுத்த தடுப்பூசி ${nextVac.vaccineNameTa} ${nextVac.dueDate} அன்று உள்ளது.`
              : ''
          }`
        : `Hello ${state.patient.nameEn}. Today you have completed ${completed} of ${total} medicine, food, and water tasks. ${
            nextAppt
              ? `Your next hospital visit is on ${nextAppt.date} at ${nextAppt.time} with ${nextAppt.doctorName}, estimated wait ${nextAppt.estimatedWaitMinutes} minutes.`
              : ''
          } ${
            nextVac
              ? `Your next vaccination is ${nextVac.vaccineNameEn} due on ${nextVac.dueDate}.`
              : ''
          }`;
    handleSpeak(text);
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'elderly-care', label: t.nav.elderlyCare, icon: Pill },
    { id: 'hospital', label: t.nav.hospital, icon: Hospital },
    { id: 'reports', label: t.nav.reports, icon: FileText },
    { id: 'vaccinations', label: t.nav.vaccinations, icon: Syringe },
    { id: 'agents', label: t.nav.agents, icon: Bot },
    { id: 'caregiver', label: t.nav.caregiver, icon: Users },
  ];

  const unreadCount =
    state?.notifications.filter((n) => !n.read || n.approvalStatus === 'pending')
      .length || 0;

  return (
    <div className="min-h-screen bg-[#F5F9FF] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-sky-200 bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-sky-100 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-700 text-white">
            <HeartPulse className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-display text-lg font-bold text-slate-900 whitespace-nowrap">
            {t.brandTitle}
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[46px] w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-700 hover:bg-sky-50 hover:text-sky-900'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-sky-100 p-4">
          <button
            type="button"
            onClick={() => setEmergencyOpen(true)}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 cursor-pointer"
          >
            <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.emergencyBtn}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white border-r border-sky-200">
            <div className="flex h-16 items-center justify-between border-b border-sky-100 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-700 text-white">
                  <HeartPulse className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="font-display text-lg font-bold text-slate-900">
                  {t.brandTitle}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex min-h-[48px] w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-base font-semibold cursor-pointer ${
                      active
                        ? 'bg-sky-700 text-white'
                        : 'text-slate-700 hover:bg-sky-50'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex min-h-[64px] items-center justify-between gap-4 border-b border-sky-200 bg-white px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-sky-200 text-slate-700 hover:bg-sky-50 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate font-display text-lg font-bold text-slate-900 sm:text-xl">
              {navItems.find((i) => i.id === activeTab)?.label || t.brandTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* English / Tamil Switch */}
            <div
              role="group"
              aria-label="Language Switch"
              className="flex items-center rounded-lg border border-sky-200 bg-sky-50 p-0.5"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[38px] rounded-md px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  lang === 'en'
                    ? 'bg-white text-sky-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('ta')}
                className={`min-h-[38px] rounded-md px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  lang === 'ta'
                    ? 'bg-white text-sky-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                தமிழ்
              </button>
            </div>

            <button
              type="button"
              onClick={() => setVoiceDrawerOpen(true)}
              className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mic className="h-4 w-4 text-sky-700" aria-hidden="true" />
              <span className="hidden sm:inline">{t.voiceAssistantBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setNotifCenterOpen((v) => !v)}
              aria-label={t.notificationsBtn}
              className="relative flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Bell className="h-4 w-4 text-sky-700" aria-hidden="true" />
              <span className="hidden md:inline tabular-nums">
                {unreadCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEmergencyOpen(true)}
              className="flex min-h-[42px] items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-sm font-bold text-white hover:bg-red-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.emergencyBtn}</span>
            </button>
          </div>
        </header>

        {/* Active Voice Playback Caption Bar */}
        {isSpeaking && (
          <div className="border-b border-sky-200 bg-sky-700 px-4 py-2.5 text-white sm:px-6">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-sm font-medium min-w-0">
                <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{spokenCaption}</span>
              </div>
              <button
                type="button"
                onClick={handleStopSpeaking}
                className="flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md bg-white px-3 py-1 text-xs font-bold text-sky-900 hover:bg-sky-50 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.stopAudioBtn}</span>
              </button>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toastMessage && (
          <div className="mx-auto mt-4 w-full max-w-7xl px-4 sm:px-6">
            <div className="flex items-center justify-between rounded-lg border border-sky-300 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-950">
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage('')}
                className="text-sky-800 hover:text-sky-950 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {loading ? (
            <div className="space-y-4">
              <div className="h-28 rounded-xl border border-sky-100 bg-white p-6 animate-pulse" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="h-24 rounded-xl border border-sky-100 bg-white animate-pulse" />
                <div className="h-24 rounded-xl border border-sky-100 bg-white animate-pulse" />
                <div className="h-24 rounded-xl border border-sky-100 bg-white animate-pulse" />
                <div className="h-24 rounded-xl border border-sky-100 bg-white animate-pulse" />
              </div>
            </div>
          ) : loadError || !state ? (
            <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
              <p className="text-base font-semibold text-red-700">
                {loadError || 'Unable to load application data.'}
              </p>
              <button
                type="button"
                onClick={() => void fetchState()}
                className="mt-4 min-h-[44px] rounded-lg bg-sky-700 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-800 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  lang={lang}
                  state={state}
                  onUpdateConsent={handleUpdateConsent}
                  onToggleReminder={handleToggleReminder}
                  onSpeakReminder={handleSpeakReminder}
                  onSpeakDailySummary={speakDailySummary}
                  onRespondNotification={handleRespondNotification}
                  onRunAgentWorkflow={handleRunAgentWorkflow}
                  onNavigate={(tab) => setActiveTab(tab as ActiveTab)}
                  busyAction={busyAction}
                />
              )}

              {activeTab === 'elderly-care' && (
                <ElderlyCareView
                  lang={lang}
                  reminders={state.reminders}
                  onAddReminder={handleAddReminder}
                  onToggleReminder={handleToggleReminder}
                  onDeleteReminder={handleDeleteReminder}
                  onSpeakReminder={handleSpeakReminder}
                />
              )}

              {activeTab === 'hospital' && (
                <HospitalView
                  lang={lang}
                  slots={state.slots}
                  appointments={state.appointments}
                  onBookSlot={handleBookSlot}
                  onAppointmentAction={handleAppointmentAction}
                />
              )}

              {activeTab === 'reports' && (
                <MedicalReportsView
                  lang={lang}
                  reports={state.reports}
                  consent={state.consent}
                  onGrantConsent={() => handleUpdateConsent(true)}
                  onUploadReport={handleUploadReport}
                  onSpeak={handleSpeak}
                />
              )}

              {activeTab === 'vaccinations' && (
                <VaccinationsView
                  lang={lang}
                  vaccinations={state.vaccinations}
                  onAddVaccination={handleAddVaccination}
                  onVaccinationAction={handleVaccinationAction}
                  onSpeak={handleSpeak}
                />
              )}

              {activeTab === 'agents' && (
                <AgentWorkflowView
                  lang={lang}
                  state={state}
                  onRunWorkflow={handleRunAgentWorkflow}
                  onGrantConsent={() => handleUpdateConsent(true)}
                  onRespondNotification={handleRespondNotification}
                  running={busyAction === 'workflow'}
                  errorMsg={workflowError}
                />
              )}

              {activeTab === 'caregiver' && (
                <CaregiverView
                  lang={lang}
                  state={state}
                  onUpdateConsent={handleUpdateConsent}
                  onAddCaregiverNote={handleAddCaregiverNote}
                  onResetDemo={handleResetDemo}
                  onOpenEmergency={() => setEmergencyOpen(true)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Smart Notification Center Slide-Over */}
      {notifCenterOpen && state && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="flex h-full w-full max-w-md flex-col bg-white border-l border-sky-200 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {t.sections.pendingNotifications}
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  {unreadCount} {lang === 'ta' ? 'நிலுவை / படிக்காதவை' : 'unread or pending'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {lang === 'ta' ? 'அனைத்தும் படித்தவை' : 'Mark Read'}
                </button>
                <button
                  type="button"
                  onClick={() => setNotifCenterOpen(false)}
                  aria-label="Close notifications"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {state.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-lg border p-4 ${
                    n.approvalStatus === 'pending'
                      ? 'border-amber-300 bg-amber-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-sky-800">
                      {t.agents[n.agentId].name}
                    </span>
                    <span className="tabular-nums">
                      {new Date(n.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {lang === 'ta' ? n.titleTa : n.titleEn}
                  </div>
                  <p className="mt-1 text-sm text-slate-700">
                    {lang === 'ta' ? n.messageTa : n.messageEn}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleSpeak(
                          lang === 'ta'
                            ? `${n.titleTa}. ${n.messageTa}`
                            : `${n.titleEn}. ${n.messageEn}`
                        )
                      }
                      className="flex min-h-[36px] items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.actions.speak}</span>
                    </button>

                    {n.requiresApproval && n.approvalStatus === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRespondNotification(n.id, 'approved')}
                          className="flex min-h-[36px] items-center gap-1 rounded-md bg-sky-700 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-800 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.actions.approve}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondNotification(n.id, 'declined')}
                          className="flex min-h-[36px] items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <span>{t.actions.decline}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Emergency Contact Modal */}
      {state && (
        <EmergencyModal
          open={emergencyOpen}
          onClose={() => setEmergencyOpen(false)}
          lang={lang}
          patient={state.patient}
          onSpeakEmergencyInfo={() =>
            handleSpeak(
              lang === 'ta'
                ? `அவசர உதவி எண் 108. குடும்ப பராமரிப்பாளர் ${state.patient.caregiverName}, எண் ${state.patient.caregiverPhone}. நோயாளி பெயர் ${state.patient.nameTa}, இரத்த வகை ${state.patient.bloodGroup}.`
                : `Emergency ambulance is 108. Primary caregiver is ${state.patient.caregiverName} at ${state.patient.caregiverPhone}. Patient ${state.patient.nameEn}, blood group ${state.patient.bloodGroup}.`
            )
          }
        />
      )}

      {/* Voice Assistant Drawer */}
      {state && (
        <VoiceAssistantDrawer
          open={voiceDrawerOpen}
          onClose={() => setVoiceDrawerOpen(false)}
          lang={lang}
          state={state}
          isSpeaking={isSpeaking}
          onSpeak={handleSpeak}
          onStopSpeaking={handleStopSpeaking}
          onNavigate={(tab) => {
            setActiveTab(tab as ActiveTab);
            setVoiceDrawerOpen(false);
          }}
        />
      )}
    </div>
  );
}
