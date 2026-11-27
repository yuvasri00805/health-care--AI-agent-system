import {
  CheckCircle2,
  Clock,
  Volume2,
  CalendarClock,
  Syringe,
  FileText,
  Bell,
  Bot,
  ArrowRight,
  Check,
  X,
} from 'lucide-react';
import type {
  AgentId,
  HealthcareAppState,
  Language,
} from '../shared/types.ts';
import { getUiText } from '../i18n/translations.ts';
import { ConsentBanner } from './ConsentBanner.tsx';

interface DashboardViewProps {
  lang: Language;
  state: HealthcareAppState;
  onUpdateConsent: (granted: boolean) => Promise<void>;
  onToggleReminder: (id: string, completed: boolean) => Promise<void>;
  onSpeakReminder: (id: string, text: string) => void;
  onSpeakDailySummary: () => void;
  onRespondNotification: (id: string, decision: 'approved' | 'declined') => Promise<void>;
  onRunAgentWorkflow: () => Promise<void>;
  onNavigate: (tab: string) => void;
  busyAction: string | null;
}

export function DashboardView({
  lang,
  state,
  onUpdateConsent,
  onToggleReminder,
  onSpeakReminder,
  onSpeakDailySummary,
  onRespondNotification,
  onRunAgentWorkflow,
  onNavigate,
  busyAction,
}: DashboardViewProps) {
  const t = getUiText(lang);

  const completedReminders = state.reminders.filter((r) => r.completed).length;
  const totalReminders = state.reminders.length;
  const activeAppointments = state.appointments.filter(
    (a) => a.status === 'scheduled' || a.status === 'rescheduled'
  );
  const completedVaccines = state.vaccinations.filter((v) => v.status === 'completed').length;
  const pendingApprovals = state.notifications.filter(
    (n) => n.requiresApproval && n.approvalStatus === 'pending'
  );

  const agentIds: AgentId[] = [
    'elderly_care',
    'hospital_mgmt',
    'medical_report',
    'vaccination',
  ];

  const nextAppt = activeAppointments[0];
  const nextVaccine = state.vaccinations.find((v) => v.status !== 'completed');

  return (
    <div className="space-y-6">
      <ConsentBanner
        lang={lang}
        consent={state.consent}
        onUpdateConsent={onUpdateConsent}
        loading={busyAction === 'consent'}
      />

      {/* Daily Healthcare Summary */}
      <section className="rounded-xl border border-sky-200 bg-gradient-to-br from-white to-sky-50/70 p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="text-xs font-medium text-sky-800">
              {lang === 'ta' ? state.patient.nameTa : state.patient.nameEn} ·{' '}
              {lang === 'ta' ? `வயது ${state.patient.age}` : `Age ${state.patient.age}`} ·{' '}
              {state.patient.bloodGroup}
            </div>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              {t.dailySummaryTitle}
            </h2>
            <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-700">
              {lang === 'ta'
                ? `இன்று ${totalReminders} தினசரி பராமரிப்பு பணிகளில் ${completedReminders} முடிந்துள்ளன. ${
                    nextAppt
                      ? `அடுத்த மருத்துவ சந்திப்பு ${nextAppt.date} அன்று ${nextAppt.time} மணிக்கு ${nextAppt.doctorName} உடன் (கணிக்கப்பட்ட காத்திருப்பு ~${nextAppt.estimatedWaitMinutes} நிமிடங்கள்).`
                      : 'தற்போது வரவிருக்கும் மருத்துவ சந்திப்புகள் இல்லை.'
                  } ${
                    nextVaccine
                      ? `அடுத்த தடுப்பூசி: ${nextVaccine.vaccineNameTa} (${nextVaccine.dueDate}).`
                      : ''
                  }`
                : `Today ${completedReminders} of ${totalReminders} medicine, meal, and hydration tasks are completed. ${
                    nextAppt
                      ? `Next hospital visit is on ${nextAppt.date} at ${nextAppt.time} with ${nextAppt.doctorName} (estimated wait ~${nextAppt.estimatedWaitMinutes} mins).`
                      : 'No upcoming hospital visits scheduled.'
                  } ${
                    nextVaccine
                      ? `Next vaccination due: ${nextVaccine.vaccineNameEn} on ${nextVaccine.dueDate}.`
                      : ''
                  }`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onSpeakDailySummary}
              className="flex min-h-[46px] whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-sky-300 bg-white px-4 py-2.5 text-sm font-semibold text-sky-900 hover:bg-sky-50 cursor-pointer"
            >
              <Volume2 className="h-5 w-5 text-sky-700" aria-hidden="true" />
              <span>{t.speakSummaryBtn}</span>
            </button>
            <button
              type="button"
              disabled={busyAction === 'workflow'}
              onClick={onRunAgentWorkflow}
              className="flex min-h-[46px] whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
            >
              <Bot className="h-5 w-5" aria-hidden="true" />
              <span>
                {busyAction === 'workflow' ? t.runningAgentsBtn : t.runAgentsBtn}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Metric Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-sky-200 bg-white p-5">
          <div className="text-sm font-medium text-slate-600">{t.stats.medsToday}</div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {completedReminders}/{totalReminders}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {lang === 'ta' ? 'மருந்து, உணவு & தண்ணீர்' : 'Medicines, meals & water'}
          </div>
        </div>

        <div className="rounded-xl border border-sky-200 bg-white p-5">
          <div className="text-sm font-medium text-slate-600">{t.stats.nextVisit}</div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {nextAppt ? `${nextAppt.date}` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {nextAppt
              ? `${nextAppt.time} · ~${nextAppt.estimatedWaitMinutes} min wait`
              : lang === 'ta'
                ? 'சந்திப்பு இல்லை'
                : 'No visit scheduled'}
          </div>
        </div>

        <div className="rounded-xl border border-sky-200 bg-white p-5">
          <div className="text-sm font-medium text-slate-600">{t.stats.vaccines}</div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {completedVaccines}/{state.vaccinations.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {nextVaccine
              ? `${lang === 'ta' ? 'அடுத்தது:' : 'Next:'} ${nextVaccine.dueDate}`
              : lang === 'ta'
                ? 'அனைத்தும் முடிந்தன'
                : 'All up to date'}
          </div>
        </div>

        <div className="rounded-xl border border-sky-200 bg-white p-5">
          <div className="text-sm font-medium text-slate-600">
            {t.stats.pendingApprovals}
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {pendingApprovals.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {lang === 'ta'
              ? 'முகவர் பரிந்துரைகள்'
              : 'Agent actions awaiting review'}
          </div>
        </div>
      </section>

      {/* Main 2-Column Dashboard Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Today's Medicine & Care Reminders */}
        <section className="rounded-xl border border-sky-200 bg-white p-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h3 className="text-lg font-bold text-slate-900">
              {t.sections.todaysReminders}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('elderly-care')}
              className="flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{lang === 'ta' ? 'அனைத்தையும் பார்' : 'Manage All'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {state.reminders.slice(0, 5).map((rem) => (
              <div
                key={rem.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span className="font-semibold text-sky-800 capitalize">
                      {rem.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{rem.time}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rem.date}</span>
                  </div>
                  <div
                    className={`mt-0.5 text-base font-semibold ${
                      rem.completed ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {lang === 'ta' ? rem.titleTa : rem.titleEn}
                  </div>
                  <div className="text-sm text-slate-600">
                    {lang === 'ta' ? rem.instructionsTa : rem.instructionsEn}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSpeakReminder(
                        rem.id,
                        lang === 'ta'
                          ? `${rem.time} மணிக்கு ${rem.titleTa}. ${rem.instructionsTa}`
                          : `${rem.titleEn} at ${rem.time}. ${rem.instructionsEn}`
                      )
                    }
                    aria-label={`${t.actions.speak} ${rem.titleEn}`}
                    className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-medium text-sky-900 hover:bg-sky-100 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t.actions.speak}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleReminder(rem.id, !rem.completed)}
                    className={`flex min-h-[42px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      rem.completed
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-sky-700 text-white hover:bg-sky-800'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {rem.completed ? t.actions.completed : t.actions.markDone}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pending Notifications & Agent Approvals */}
        <section className="rounded-xl border border-sky-200 bg-white p-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-sky-700" aria-hidden="true" />
              <h3 className="text-lg font-bold text-slate-900">
                {t.sections.pendingNotifications}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agents')}
              className="flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{lang === 'ta' ? 'செயல்பாட்டு விவரம்' : 'Workflow Log'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {state.notifications.slice(0, 4).map((notif) => (
              <div
                key={notif.id}
                className={`rounded-lg border p-4 ${
                  notif.approvalStatus === 'pending'
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-sky-800">
                    {t.agents[notif.agentId].name}
                  </span>
                  <span className="tabular-nums">
                    {new Date(notif.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="mt-1 text-base font-semibold text-slate-900">
                  {lang === 'ta' ? notif.titleTa : notif.titleEn}
                </div>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  {lang === 'ta' ? notif.messageTa : notif.messageEn}
                </p>

                {notif.requiresApproval && notif.approvalStatus === 'pending' && (
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onRespondNotification(notif.id, 'approved')}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-sky-800 cursor-pointer"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>{t.actions.approve}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondNotification(notif.id, 'declined')}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      <span>{t.actions.decline}</span>
                    </button>
                  </div>
                )}

                {notif.requiresApproval && notif.approvalStatus !== 'pending' && (
                  <div className="mt-2 text-xs font-semibold text-slate-600">
                    {notif.approvalStatus === 'approved'
                      ? `${t.actions.approvedLabel} · ${notif.approvedBy || ''}`
                      : t.actions.declinedLabel}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Upcoming Appointments & Wait Time Prediction */}
        <section className="rounded-xl border border-sky-200 bg-white p-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-sky-700" aria-hidden="true" />
              <h3 className="text-lg font-bold text-slate-900">
                {t.sections.upcomingAppointments}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('hospital')}
              className="flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{lang === 'ta' ? 'நேரம் மாற்று / பதிவு' : 'Book & Reschedule'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {activeAppointments.length === 0 ? (
              <p className="text-sm text-slate-600">
                {lang === 'ta'
                  ? 'வரவிருக்கும் சந்திப்புகள் இல்லை.'
                  : 'No upcoming appointments scheduled.'}
              </p>
            ) : (
              activeAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className="rounded-lg border border-slate-200 bg-sky-50/40 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-base font-bold text-slate-900">
                      {appt.doctorName}
                    </span>
                    <span className="font-mono text-sm font-semibold text-sky-800 tabular-nums">
                      {appt.date} · {appt.time}
                    </span>
                  </div>
                  <div className="mt-1 text-sm text-slate-700">
                    {appt.department} · {appt.hospital}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                    <Clock className="h-4 w-4 text-sky-700" aria-hidden="true" />
                    <span className="font-semibold tabular-nums">
                      {lang === 'ta'
                        ? `கணிக்கப்பட்ட காத்திருப்பு: ~${appt.estimatedWaitMinutes} நிமிடங்கள்`
                        : `Predicted Wait Time: ~${appt.estimatedWaitMinutes} mins`}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-xs text-slate-500">
                      {appt.waitBasisNote}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Vaccination Status & Recent Medical Reports */}
        <section className="rounded-xl border border-sky-200 bg-white p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Syringe className="h-5 w-5 text-sky-700" aria-hidden="true" />
                <h3 className="text-lg font-bold text-slate-900">
                  {t.sections.vaccinationStatus}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('vaccinations')}
                className="flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
              >
                <span>{lang === 'ta' ? 'பதிவுகள்' : 'View All'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-3 divide-y divide-slate-100">
              {state.vaccinations.slice(0, 3).map((vac) => (
                <div
                  key={vac.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {lang === 'ta' ? vac.vaccineNameTa : vac.vaccineNameEn}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {vac.doseLabel} · {vac.dueDate}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold capitalize ${
                      vac.status === 'completed'
                        ? 'text-emerald-700'
                        : vac.status === 'upcoming'
                          ? 'text-sky-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {vac.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-sky-700" aria-hidden="true" />
                <h3 className="text-lg font-bold text-slate-900">
                  {t.sections.recentReports}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
              >
                <span>{lang === 'ta' ? 'பதிவேற்று' : 'Upload Report'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {state.reports.slice(0, 2).map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 text-sm">
                      {rep.fileName}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {rep.uploadedAt} ·{' '}
                      {rep.isSample ? t.sampleTag : rep.analyzedByModel}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700 line-clamp-2">
                    {lang === 'ta' ? rep.summaryTa : rep.summaryEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* AI Agent Activity Status */}
      <section className="rounded-xl border border-sky-200 bg-white p-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {t.sections.agentActivity}
            </h3>
            <p className="text-sm text-slate-600">
              {state.lastWorkflowRun
                ? `${lang === 'ta' ? 'கடைசி ஒருங்கிணைப்பு:' : 'Last coordinated run:'} ${new Date(
                    state.lastWorkflowRun.ranAt
                  ).toLocaleString()} · ${state.lastWorkflowRun.model}`
                : lang === 'ta'
                  ? '4 முகவர்களையும் இயக்க மேலே உள்ள பொத்தானை அழுத்தவும்.'
                  : 'Click "Run 4-Agent Care Coordination" to analyze current records with Gemini AI.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('agents')}
            className="text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer whitespace-nowrap shrink-0"
          >
            {lang === 'ta' ? 'முழு செயல்பாட்டு வரைபடம் →' : 'Open Workflow Console →'}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {agentIds.map((id) => {
            const liveStatus = state.lastWorkflowRun?.agentStatuses[id];
            return (
              <div
                key={id}
                className="rounded-lg border border-sky-100 bg-sky-50/40 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {t.agents[id].name}
                  </span>
                  <span className="text-xs font-semibold text-sky-800 capitalize">
                    {liveStatus
                      ? liveStatus.state.replace('_', ' ')
                      : state.consent.granted
                        ? 'standby'
                        : 'consent needed'}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-600">
                  {liveStatus
                    ? lang === 'ta'
                      ? liveStatus.lastFocusTa
                      : liveStatus.lastFocusEn
                    : t.agents[id].role}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
