import { Bot, ArrowRight, Check, X, ShieldAlert, Sparkles } from 'lucide-react';
import type {
  AgentId,
  HealthcareAppState,
  Language,
} from '../shared/types.ts';
import { getUiText } from '../i18n/translations.ts';

interface AgentWorkflowViewProps {
  lang: Language;
  state: HealthcareAppState;
  onRunWorkflow: () => Promise<void>;
  onGrantConsent: () => Promise<void>;
  onRespondNotification: (id: string, decision: 'approved' | 'declined') => Promise<void>;
  running: boolean;
  errorMsg: string;
}

export function AgentWorkflowView({
  lang,
  state,
  onRunWorkflow,
  onGrantConsent,
  onRespondNotification,
  running,
  errorMsg,
}: AgentWorkflowViewProps) {
  const t = getUiText(lang);
  const wf = state.lastWorkflowRun;

  const stages = [
    { key: 'monitor', en: '1. Monitor Patient Data', ta: '1. தரவைக் கண்காணி' },
    { key: 'identify', en: '2. Identify Care Needs', ta: '2. தேவைகளைக் கண்டறி' },
    { key: 'analyze', en: '3. Analyze Information', ta: '3. தகவலை ஆய்வு செய்' },
    { key: 'plan', en: '4. Create Action Plan', ta: '4. செயல் திட்டம் உருவாக்கு' },
    { key: 'notify', en: '5. Send Notifications', ta: '5. அறிவிப்புகளை அனுப்பு' },
    { key: 'approval', en: '6. Request Approval', ta: '6. அனுமதி கோரு' },
  ];

  const agentIds: AgentId[] = [
    'elderly_care',
    'hospital_mgmt',
    'medical_report',
    'vaccination',
  ];

  const approvalNotifs = state.notifications.filter((n) => n.requiresApproval);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-sky-200 bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {lang === 'ta'
                ? '4-முகவர் ஒருங்கிணைந்த AI செயல்பாடு'
                : '4-Agent Coordinated Healthcare Workflow'}
            </h2>
            <p className="mt-1 max-w-3xl text-base text-slate-600">
              {lang === 'ta'
                ? 'நான்கு சிறப்பு முகவர்களும் நோயாளி தகவல்களை ஆய்வு செய்து, தங்களுக்குள் தகவல் பரிமாறி, முக்கிய நடவடிக்கைகளுக்கு உங்கள் அனுமதியைக் கோருகின்றன.'
                : 'Four specialized AI agents monitor patient care, exchange findings, build a 6-step action plan, and request user or caregiver approval before key actions.'}
            </p>
          </div>

          <button
            type="button"
            disabled={running}
            onClick={onRunWorkflow}
            className="flex min-h-[48px] whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
          >
            <Bot className="h-5 w-5" aria-hidden="true" />
            <span>{running ? t.runningAgentsBtn : t.runAgentsBtn}</span>
          </button>
        </div>

        {!state.consent.granted && (
          <div className="mt-4 flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'ta'
                  ? 'முகவர் ஒருங்கிணைப்பை இயக்க நோயாளி தரவு அனுமதி தேவை.'
                  : 'Patient data consent must be granted before AI agents analyze records.'}
              </span>
            </div>
            <button
              type="button"
              onClick={onGrantConsent}
              className="min-h-[40px] whitespace-nowrap shrink-0 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 cursor-pointer"
            >
              {t.grantConsentBtn}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {errorMsg}
          </div>
        )}

        {/* 6-Stage Pipeline Strip */}
        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {stages.map((st) => (
            <div
              key={st.key}
              className={`rounded-lg border p-3 text-xs font-semibold ${
                wf
                  ? 'border-sky-300 bg-sky-50 text-sky-950'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              {lang === 'ta' ? st.ta : st.en}
            </div>
          ))}
        </div>
      </section>

      {/* 4 Agents Status Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {agentIds.map((id) => {
          const status = wf?.agentStatuses[id];
          return (
            <div
              key={id}
              className="rounded-xl border border-sky-200 bg-white p-5"
            >
              <div className="text-xs font-semibold text-sky-700 capitalize">
                {status ? status.state.replace('_', ' ') : 'standby'}
              </div>
              <h3 className="mt-1 text-base font-bold text-slate-900">
                {t.agents[id].name}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {status
                  ? lang === 'ta'
                    ? status.lastFocusTa
                    : status.lastFocusEn
                  : t.agents[id].role}
              </p>
            </div>
          );
        })}
      </section>

      {/* Inter-Agent Communications & Action Plan */}
      {!wf ? (
        <section className="rounded-xl border border-dashed border-sky-300 bg-white p-8 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-sky-600" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold text-slate-900">
            {lang === 'ta'
              ? 'நேரடி முகவர் ஒருங்கிணைப்பு இன்னும் இயக்கப்படவில்லை'
              : 'No Live AI Coordination Run Yet'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-600">
            {lang === 'ta'
              ? 'உண்மையான Gemini AI மூலம் 4 முகவர்களும் நோயாளி தரவை ஆய்வு செய்து செயல் திட்டத்தை உருவாக்க மேலே உள்ள பொத்தானை அழுத்தவும்.'
              : 'Grant consent and click "Run 4-Agent Care Coordination" above to see real inter-agent communication, action planning, and approval requests generated from current patient records.'}
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-sky-200 bg-white p-6">
            <h3 className="text-lg font-bold text-slate-900">
              {lang === 'ta'
                ? 'முகவர்களுக்கிடையேயான தகவல் பரிமாற்றம்'
                : 'Inter-Agent Communication Log'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {new Date(wf.ranAt).toLocaleString()} · {wf.model}
            </p>
            <div className="mt-4 space-y-3">
              {wf.communications.map((msg, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-sky-50/40 p-3.5"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-sky-900">
                    <span>{t.agents[msg.fromAgent].name}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.agents[msg.toAgent].name}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-800">
                    {lang === 'ta' ? msg.messageTa : msg.messageEn}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-sky-200 bg-white p-6">
            <h3 className="text-lg font-bold text-slate-900">
              {lang === 'ta'
                ? 'ஒருங்கிணைந்த செயல் திட்டம்'
                : 'Coordinated Action Plan'}
            </h3>
            <div className="mt-4 space-y-3">
              {wf.actionPlan.map((step) => (
                <div
                  key={step.stepNumber}
                  className="rounded-lg border border-slate-200 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-bold text-sky-800">
                      0{step.stepNumber}. {t.agents[step.ownerAgent].name}
                    </span>
                    <span className="capitalize">{step.stage}</span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {lang === 'ta' ? step.titleTa : step.titleEn}
                  </div>
                  <p className="mt-1 text-sm text-slate-700">
                    {lang === 'ta' ? step.detailTa : step.detailEn}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Approval Queue */}
      <section className="rounded-xl border border-sky-200 bg-white p-6">
        <h3 className="text-lg font-bold text-slate-900">
          {lang === 'ta'
            ? 'பயனர் / பராமரிப்பாளர் அனுமதி கோரிக்கைகள்'
            : 'Important Actions Requiring User / Caregiver Approval'}
        </h3>
        <div className="mt-4 space-y-3">
          {approvalNotifs.map((notif) => (
            <div
              key={notif.id}
              className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="text-xs font-semibold text-sky-800">
                  {t.agents[notif.agentId].name}
                </div>
                <div className="mt-0.5 text-base font-bold text-slate-900">
                  {lang === 'ta' ? notif.titleTa : notif.titleEn}
                </div>
                <p className="mt-1 text-sm text-slate-700">
                  {lang === 'ta' ? notif.messageTa : notif.messageEn}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {notif.approvalStatus === 'pending' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onRespondNotification(notif.id, 'approved')}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 cursor-pointer"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>{t.actions.approve}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondNotification(notif.id, 'declined')}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      <span>{t.actions.decline}</span>
                    </button>
                  </>
                ) : (
                  <span className="text-sm font-bold text-slate-700 capitalize">
                    {notif.approvalStatus}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
