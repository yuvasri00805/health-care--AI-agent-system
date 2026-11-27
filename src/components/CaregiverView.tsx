import { useState, type FormEvent } from 'react';
import { UserCheck, PhoneCall, RotateCcw, Plus, HeartPulse } from 'lucide-react';
import type { HealthcareAppState, Language } from '../shared/types.ts';
import { ConsentBanner } from './ConsentBanner.tsx';

interface CaregiverViewProps {
  lang: Language;
  state: HealthcareAppState;
  onUpdateConsent: (granted: boolean) => Promise<void>;
  onAddCaregiverNote: (payload: {
    noteEn: string;
    flaggedForDoctor: boolean;
  }) => Promise<void>;
  onResetDemo: () => Promise<void>;
  onOpenEmergency: () => void;
}

export function CaregiverView({
  lang,
  state,
  onUpdateConsent,
  onAddCaregiverNote,
  onResetDemo,
  onOpenEmergency,
}: CaregiverViewProps) {
  const [noteText, setNoteText] = useState('');
  const [flagged, setFlagged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [patientImgError, setPatientImgError] = useState(false);
  const [caregiverImgError, setCaregiverImgError] = useState(false);

  const completedCount = state.reminders.filter((r) => r.completed).length;
  const adherencePct =
    state.reminders.length > 0
      ? Math.round((completedCount / state.reminders.length) * 100)
      : 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSubmitting(true);
    try {
      await onAddCaregiverNote({
        noteEn: noteText.trim(),
        flaggedForDoctor: flagged,
      });
      setNoteText('');
      setFlagged(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ConsentBanner
        lang={lang}
        consent={state.consent}
        onUpdateConsent={onUpdateConsent}
      />

      {/* Patient & Family Caregiver Profiles */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-sky-200 bg-white p-6">
          <div className="flex items-start gap-4">
            {patientImgError ? (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
                <HeartPulse className="h-9 w-9" aria-hidden="true" />
              </div>
            ) : (
              <img
                src="/src/assets/images/avatar_patient_elderly_1795752450627.jpg"
                alt={state.patient.nameEn}
                referrerPolicy="no-referrer"
                onError={() => setPatientImgError(true)}
                className="h-20 w-20 shrink-0 rounded-xl border border-sky-100 object-cover"
              />
            )}
            <div>
              <div className="text-xs font-semibold text-sky-800">
                {lang === 'ta' ? 'நோயாளி விவரம்' : 'Patient Profile'} ·{' '}
                {state.patient.id}
              </div>
              <h2 className="mt-0.5 text-xl font-bold text-slate-900">
                {lang === 'ta' ? state.patient.nameTa : state.patient.nameEn}
              </h2>
              <div className="mt-1 text-sm text-slate-600">
                {lang === 'ta'
                  ? `வயது ${state.patient.age} · இரத்த வகை ${state.patient.bloodGroup}`
                  : `Age ${state.patient.age} · Blood Group ${state.patient.bloodGroup}`}
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div>
              <span className="font-semibold text-slate-700">
                {lang === 'ta' ? 'உடல்நிலை:' : 'Conditions:'}
              </span>{' '}
              <span className="text-slate-800">
                {(lang === 'ta'
                  ? state.patient.conditionsTa
                  : state.patient.conditionsEn
                ).join(', ')}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-700">
                {lang === 'ta' ? 'ஒவ்வாமை:' : 'Allergies:'}
              </span>{' '}
              <span className="font-semibold text-red-700">
                {(lang === 'ta'
                  ? state.patient.allergiesTa
                  : state.patient.allergiesEn
                ).join(', ')}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-700">
                {lang === 'ta' ? 'முதன்மை மருத்துவர்:' : 'Primary Doctor:'}
              </span>{' '}
              <span className="text-slate-800">{state.patient.primaryDoctor}</span>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-sky-200 bg-white p-6">
          <div className="flex items-start gap-4">
            {caregiverImgError ? (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
                <UserCheck className="h-9 w-9" aria-hidden="true" />
              </div>
            ) : (
              <img
                src="/src/assets/images/avatar_caregiver_family_1795752451518.jpg"
                alt={state.patient.caregiverName}
                referrerPolicy="no-referrer"
                onError={() => setCaregiverImgError(true)}
                className="h-20 w-20 shrink-0 rounded-xl border border-sky-100 object-cover"
              />
            )}
            <div>
              <div className="text-xs font-semibold text-sky-800">
                {lang === 'ta' ? 'குடும்ப பராமரிப்பாளர்' : 'Family Caregiver Dashboard'}
              </div>
              <h3 className="mt-0.5 text-xl font-bold text-slate-900">
                {state.patient.caregiverName}
              </h3>
              <div className="mt-1 text-sm text-slate-600">
                {lang === 'ta'
                  ? state.patient.caregiverRelationTa
                  : state.patient.caregiverRelationEn}
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <div className="rounded-lg bg-sky-50/70 p-3">
              <div className="text-xs text-slate-600">
                {lang === 'ta' ? 'இன்றைய செயல்பாடு' : "Today's Task Adherence"}
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {adherencePct}%
              </div>
            </div>
            <div className="rounded-lg bg-sky-50/70 p-3">
              <div className="text-xs text-slate-600">
                {lang === 'ta' ? 'மருந்துகள் முடிந்தவை' : 'Completed Reminders'}
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {completedCount}/{state.reminders.length}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenEmergency}
              className="flex min-h-[44px] items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>
                {lang === 'ta' ? 'அவசர தொடர்பு' : 'Open Emergency Contacts'}
              </span>
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              className="flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>
                {lang === 'ta' ? 'மாதிரி தரவை மீட்டமை' : 'Reset Sample Data'}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Caregiver Daily Observations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-sky-200 bg-white p-6 lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-900">
            {lang === 'ta'
              ? 'குடும்ப பராமரிப்பாளர் குறிப்புகள்'
              : 'Caregiver Check-In Log'}
          </h3>
          <div className="mt-4 space-y-3">
            {state.caregiverNotes.map((note) => (
              <div
                key={note.id}
                className="rounded-lg border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-800">
                    {note.author}
                  </span>
                  <span className="tabular-nums">
                    {new Date(note.createdAt).toLocaleString()}
                    {note.flaggedForDoctor && (
                      <span className="ml-2 font-semibold text-amber-800">
                        · {lang === 'ta' ? 'மருத்துவருக்கு குறிக்கப்பட்டது' : 'Flagged for Doctor'}
                      </span>
                    )}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-800">
                  {lang === 'ta' ? note.noteTa : note.noteEn}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-sky-200 bg-white p-6">
          <h3 className="text-lg font-bold text-slate-900">
            {lang === 'ta' ? 'புதிய குறிப்பு சேர்' : 'Add Caregiver Observation'}
          </h3>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                {lang === 'ta' ? 'இன்றைய கவனிப்பு' : 'Daily Observation'}
              </label>
              <textarea
                rows={4}
                required
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="e.g., Walked 15 minutes in courtyard; appetite normal."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={flagged}
                onChange={(e) => setFlagged(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-700"
              />
              <span>
                {lang === 'ta'
                  ? 'அடுத்த மருத்துவ சந்திப்பில் விவாதிக்க குறிக்கவும்'
                  : 'Flag for next doctor visit'}
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-base font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              <span>{lang === 'ta' ? 'குறிப்பைச் சேமி' : 'Save Observation'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
