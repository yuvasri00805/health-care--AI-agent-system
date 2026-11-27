import { ShieldCheck, ShieldAlert } from 'lucide-react';
import type { Language, PatientConsent } from '../shared/types.ts';
import { getUiText } from '../i18n/translations.ts';

interface ConsentBannerProps {
  lang: Language;
  consent: PatientConsent;
  onUpdateConsent: (granted: boolean) => Promise<void>;
  loading?: boolean;
}

export function ConsentBanner({
  lang,
  consent,
  onUpdateConsent,
  loading = false,
}: ConsentBannerProps) {
  const t = getUiText(lang);

  return (
    <section
      aria-label={t.consentTitle}
      className={`rounded-xl border p-5 transition-colors ${
        consent.granted
          ? 'border-sky-200 bg-white'
          : 'border-amber-300 bg-amber-50/70'
      }`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
              consent.granted
                ? 'bg-sky-100 text-sky-700'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {consent.granted ? (
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                {t.consentTitle}
              </h2>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span
                className={`text-sm font-medium ${
                  consent.granted ? 'text-emerald-700' : 'text-amber-800'
                }`}
              >
                {consent.granted ? t.consentGranted : t.consentNotGranted}
              </span>
            </div>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-700">
              {t.consentDesc}
            </p>
            {consent.updatedAt && (
              <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                {lang === 'ta' ? 'கடைசியாக புதுப்பிக்கப்பட்டது:' : 'Last updated:'}{' '}
                {new Date(consent.updatedAt).toLocaleString()} · {consent.grantedBy}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {consent.granted ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => onUpdateConsent(false)}
              className="min-h-[44px] whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              {t.revokeConsentBtn}
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={() => onUpdateConsent(true)}
              className="min-h-[44px] whitespace-nowrap shrink-0 rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
            >
              {t.grantConsentBtn}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
