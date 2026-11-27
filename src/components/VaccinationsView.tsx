import { useState, type FormEvent } from 'react';
import { Syringe, CheckCircle2, BellRing, Plus, Volume2 } from 'lucide-react';
import type { Language, VaccinationRecord } from '../shared/types.ts';
import { getUiText } from '../i18n/translations.ts';

interface VaccinationsViewProps {
  lang: Language;
  vaccinations: VaccinationRecord[];
  onAddVaccination: (payload: {
    vaccineNameEn: string;
    vaccineNameTa: string;
    doseLabel: string;
    dueDate: string;
    status: 'completed' | 'upcoming' | 'pending';
    clinic: string;
  }) => Promise<void>;
  onVaccinationAction: (
    id: string,
    action: 'complete' | 'send_reminder'
  ) => Promise<void>;
  onSpeak: (text: string) => void;
}

export function VaccinationsView({
  lang,
  vaccinations,
  onAddVaccination,
  onVaccinationAction,
  onSpeak,
}: VaccinationsViewProps) {
  const t = getUiText(lang);
  const [filter, setFilter] = useState<'all' | 'completed' | 'pending_upcoming'>(
    'all'
  );
  const [vaccineNameEn, setVaccineNameEn] = useState('');
  const [vaccineNameTa, setVaccineNameTa] = useState('');
  const [doseLabel, setDoseLabel] = useState('Adult Dose');
  const [dueDate, setDueDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<'completed' | 'upcoming' | 'pending'>(
    'upcoming'
  );
  const [clinic, setClinic] = useState('Apollo Senior Care Clinic, Chennai');
  const [submitting, setSubmitting] = useState(false);

  const filtered = vaccinations.filter((v) => {
    if (filter === 'completed') return v.status === 'completed';
    if (filter === 'pending_upcoming') return v.status !== 'completed';
    return true;
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!vaccineNameEn.trim()) return;
    setSubmitting(true);
    try {
      await onAddVaccination({
        vaccineNameEn: vaccineNameEn.trim(),
        vaccineNameTa: vaccineNameTa.trim() || vaccineNameEn.trim(),
        doseLabel: doseLabel.trim(),
        dueDate,
        status,
        clinic: clinic.trim(),
      });
      setVaccineNameEn('');
      setVaccineNameTa('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-sky-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {t.agents.vaccination.name}
            </h2>
            <p className="mt-1 text-base text-slate-600">
              {lang === 'ta'
                ? 'முடிந்த மற்றும் வரவிருக்கும் தடுப்பூசி பதிவுகளைப் பராமரித்து முன் நினைவூட்டல்களைப் பெறுங்கள்.'
                : 'Track completed and pending senior vaccinations, due dates, and advance clinic reminders.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-sky-50 p-1">
            {(
              [
                ['all', lang === 'ta' ? 'அனைத்தும்' : 'All'],
                ['pending_upcoming', lang === 'ta' ? 'நிலுவையில்' : 'Upcoming & Pending'],
                ['completed', lang === 'ta' ? 'முடிந்தவை' : 'Completed'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[40px] rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === key
                    ? 'bg-white text-sky-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-sky-200 bg-white p-6 lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-900">
            {lang === 'ta' ? 'தடுப்பூசி அட்டவணை' : 'Immunization Records'}
          </h3>

          <div className="mt-4 space-y-4">
            {filtered.map((vac) => (
              <div
                key={vac.id}
                className="rounded-lg border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                      <Syringe className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-base font-bold text-slate-900">
                        {lang === 'ta' ? vac.vaccineNameTa : vac.vaccineNameEn}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {vac.doseLabel} · {vac.clinic} ·{' '}
                        {vac.status === 'completed'
                          ? `${lang === 'ta' ? 'போடப்பட்ட தேதி:' : 'Given:'} ${
                              vac.administeredDate || vac.dueDate
                            }`
                          : `${lang === 'ta' ? 'தேதி:' : 'Due:'} ${vac.dueDate}`}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold capitalize ${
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

                <p className="mt-2.5 text-sm text-slate-700">
                  {lang === 'ta' ? vac.notesTa : vac.notesEn}
                </p>

                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSpeak(
                        lang === 'ta'
                          ? `${vac.vaccineNameTa}, ${vac.doseLabel}, தேதி ${vac.dueDate}.`
                          : `${vac.vaccineNameEn}, ${vac.doseLabel}, due on ${vac.dueDate}.`
                      )
                    }
                    className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t.actions.speak}</span>
                  </button>

                  {vac.status !== 'completed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onVaccinationAction(vac.id, 'send_reminder')}
                        className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <BellRing className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {vac.reminderSent
                            ? lang === 'ta'
                              ? 'நினைவூட்டல் அனுப்பப்பட்டது'
                              : 'Reminder Sent'
                            : lang === 'ta'
                              ? 'முன் நினைவூட்டல் அனுப்பு'
                              : 'Send Advance Reminder'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onVaccinationAction(vac.id, 'complete')}
                        className="flex min-h-[42px] items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {lang === 'ta'
                            ? 'போடப்பட்டது என குறி'
                            : 'Mark Completed'}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-sky-200 bg-white p-6">
          <h3 className="text-lg font-bold text-slate-900">
            {lang === 'ta' ? 'தடுப்பூசி பதிவைச் சேர்' : 'Add Vaccination Record'}
          </h3>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                {lang === 'ta' ? 'தடுப்பூசி பெயர் (English)' : 'Vaccine Name'}
              </label>
              <input
                type="text"
                required
                value={vaccineNameEn}
                onChange={(e) => setVaccineNameEn(e.target.value)}
                placeholder="e.g., Tetanus Booster (Tdap)"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                {lang === 'ta' ? 'தமிழ் பெயர் (விருப்பம்)' : 'Tamil Label (Optional)'}
              </label>
              <input
                type="text"
                value={vaccineNameTa}
                onChange={(e) => setVaccineNameTa(e.target.value)}
                placeholder="எ.கா. டெட்டனஸ் பூஸ்டர்"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  {lang === 'ta' ? 'டோஸ்' : 'Dose'}
                </label>
                <input
                  type="text"
                  value={doseLabel}
                  onChange={(e) => setDoseLabel(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  {lang === 'ta' ? 'தேதி' : 'Due / Given Date'}
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                {lang === 'ta' ? 'நிலை' : 'Status'}
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'completed' | 'upcoming' | 'pending')
                }
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900"
              >
                <option value="upcoming">Upcoming</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                {lang === 'ta' ? 'மருத்துவமனை / மையம்' : 'Clinic / Hospital'}
              </label>
              <input
                type="text"
                value={clinic}
                onChange={(e) => setClinic(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-base font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              <span>
                {lang === 'ta' ? 'தடுப்பூசி சேர்' : 'Save Vaccination Record'}
              </span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
