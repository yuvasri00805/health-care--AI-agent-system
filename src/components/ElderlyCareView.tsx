import { useState, type FormEvent } from 'react';
import {
  Pill,
  Utensils,
  Droplets,
  Volume2,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  CareReminder,
  Language,
  ReminderCategory,
} from '../shared/types.ts';
import { getUiText } from '../i18n/translations.ts';

interface ElderlyCareViewProps {
  lang: Language;
  reminders: CareReminder[];
  onAddReminder: (payload: {
    category: ReminderCategory;
    titleEn: string;
    titleTa: string;
    instructionsEn: string;
    instructionsTa: string;
    date: string;
    time: string;
  }) => Promise<void>;
  onToggleReminder: (id: string, completed: boolean) => Promise<void>;
  onDeleteReminder: (id: string) => Promise<void>;
  onSpeakReminder: (id: string, text: string) => void;
}

export function ElderlyCareView({
  lang,
  reminders,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onSpeakReminder,
}: ElderlyCareViewProps) {
  const t = getUiText(lang);
  const [filter, setFilter] = useState<'all' | ReminderCategory>('all');
  const [category, setCategory] = useState<ReminderCategory>('medicine');
  const [titleEn, setTitleEn] = useState('');
  const [titleTa, setTitleTa] = useState('');
  const [instructionsEn, setInstructionsEn] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('14:00');
  const [submitting, setSubmitting] = useState(false);

  const filtered =
    filter === 'all'
      ? reminders
      : reminders.filter((r) => r.category === filter);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim()) return;
    setSubmitting(true);
    try {
      await onAddReminder({
        category,
        titleEn: titleEn.trim(),
        titleTa: titleTa.trim() || titleEn.trim(),
        instructionsEn:
          instructionsEn.trim() || 'Follow your scheduled care reminder.',
        instructionsTa:
          instructionsEn.trim() || 'திட்டமிடப்பட்ட பராமரிப்பு நினைவூட்டலைப் பின்பற்றவும்.',
        date,
        time,
      });
      setTitleEn('');
      setTitleTa('');
      setInstructionsEn('');
    } finally {
      setSubmitting(false);
    }
  };

  const getCategoryIcon = (cat: ReminderCategory) => {
    if (cat === 'medicine') return <Pill className="h-5 w-5 text-sky-700" aria-hidden="true" />;
    if (cat === 'food') return <Utensils className="h-5 w-5 text-emerald-700" aria-hidden="true" />;
    return <Droplets className="h-5 w-5 text-cyan-700" aria-hidden="true" />;
  };

  return (
    <div className="space-y-6">
      {/* Header & Voice Schedule Overview */}
      <section className="rounded-xl border border-sky-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {t.agents.elderly_care.name}
            </h2>
            <p className="mt-1 text-base text-slate-600">
              {lang === 'ta'
                ? 'மருந்து, உணவு மற்றும் குடிநீர் நினைவூட்டல்களை தமிழ் மற்றும் ஆங்கில குரல் அறிவிப்புடன் நிர்வகிக்கவும்.'
                : 'Manage daily medicine, meal, and hydration reminders with clear English and Tamil voice alerts.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-sky-50 p-1">
            {(['all', 'medicine', 'food', 'water'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`min-h-[40px] rounded-md px-3.5 py-1.5 text-sm font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === tab
                    ? 'bg-white text-sky-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'all'
                  ? lang === 'ta'
                    ? 'அனைத்தும்'
                    : 'All'
                  : tab === 'medicine'
                    ? lang === 'ta'
                      ? 'மருந்து'
                      : 'Medicine'
                    : tab === 'food'
                      ? lang === 'ta'
                        ? 'உணவு'
                        : 'Food'
                      : lang === 'ta'
                        ? 'தண்ணீர்'
                        : 'Water'}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Daily Care Schedule List */}
        <section className="rounded-xl border border-sky-200 bg-white p-6 lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-900">
            {lang === 'ta' ? 'தினசரி பராமரிப்பு அட்டவணை' : 'Daily Care Schedule'}
          </h3>

          {filtered.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-sky-200 p-8 text-center text-slate-600">
              {lang === 'ta'
                ? 'இந்த பிரிவில் நினைவூட்டல்கள் இல்லை.'
                : 'No reminders in this category yet.'}
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {filtered.map((rem) => (
                <div
                  key={rem.id}
                  className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-50">
                      {getCategoryIcon(rem.category)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span className="font-mono text-sm font-bold text-sky-900">
                          {rem.time}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{rem.date}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{rem.category}</span>
                        {rem.voiceNotified && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-sky-700 font-medium">
                              {lang === 'ta' ? 'குரல் ஒலித்தது' : 'Voice played'}
                            </span>
                          </>
                        )}
                      </div>
                      <div
                        className={`mt-1 text-lg font-semibold ${
                          rem.completed
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900'
                        }`}
                      >
                        {lang === 'ta' ? rem.titleTa : rem.titleEn}
                      </div>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {lang === 'ta' ? rem.instructionsTa : rem.instructionsEn}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                      className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      <span>{lang === 'ta' ? 'தமிழ் / குரல்' : 'Speak'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleReminder(rem.id, !rem.completed)}
                      className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer ${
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

                    <button
                      type="button"
                      onClick={() => onDeleteReminder(rem.id)}
                      aria-label={`Delete ${rem.titleEn}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Add New Reminder Form */}
        <section className="rounded-xl border border-sky-200 bg-white p-6">
          <h3 className="text-lg font-bold text-slate-900">
            {t.actions.addReminder}
          </h3>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                {lang === 'ta' ? 'வகை' : 'Category'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ReminderCategory)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900"
              >
                <option value="medicine">
                  {lang === 'ta' ? 'மருந்து (Medicine)' : 'Medicine'}
                </option>
                <option value="food">
                  {lang === 'ta' ? 'உணவு (Food)' : 'Food / Meal'}
                </option>
                <option value="water">
                  {lang === 'ta' ? 'குடிநீர் (Water)' : 'Water / Hydration'}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                {lang === 'ta' ? 'தலைப்பு (ஆங்கிலம்)' : 'Reminder Title (English)'}
              </label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="e.g., Calcium + Vitamin D3 Tablet"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                {lang === 'ta'
                  ? 'தலைப்பு (தமிழ் - விருப்பம்)'
                  : 'Tamil Title (Optional)'}
              </label>
              <input
                type="text"
                value={titleTa}
                onChange={(e) => setTitleTa(e.target.value)}
                placeholder="எ.கா. கால்சியம் மாத்திரை"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  {lang === 'ta' ? 'தேதி' : 'Date'}
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  {lang === 'ta' ? 'நேரம்' : 'Time'}
                </label>
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                {lang === 'ta' ? 'குறிப்புகள்' : 'Dosage / Care Instructions'}
              </label>
              <textarea
                rows={3}
                value={instructionsEn}
                onChange={(e) => setInstructionsEn(e.target.value)}
                placeholder="e.g., Take 1 tablet after lunch with warm water."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-base font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              <span>{t.actions.addReminder}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
