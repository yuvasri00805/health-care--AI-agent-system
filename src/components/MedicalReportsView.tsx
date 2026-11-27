import { useState, type ChangeEvent } from 'react';
import {
  FileText,
  Upload,
  Volume2,
  ShieldAlert,
  AlertCircle,
  Eye,
} from 'lucide-react';
import type {
  Language,
  MedicalReport,
  PatientConsent,
} from '../shared/types.ts';
import { getUiText } from '../i18n/translations.ts';

interface MedicalReportsViewProps {
  lang: Language;
  reports: MedicalReport[];
  consent: PatientConsent;
  onGrantConsent: () => Promise<void>;
  onUploadReport: (payload: {
    fileName: string;
    mimeType: string;
    base64Data?: string;
    textContent?: string;
  }) => Promise<void>;
  onSpeak: (text: string) => void;
}

export function MedicalReportsView({
  lang,
  reports,
  consent,
  onGrantConsent,
  onUploadReport,
  onSpeak,
}: MedicalReportsViewProps) {
  const t = getUiText(lang);
  const [selectedId, setSelectedId] = useState<string>(reports[0]?.id || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [showOcr, setShowOcr] = useState(true);

  const activeReport =
    reports.find((r) => r.id === selectedId) || reports[0] || null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (!consent.granted || !consent.scopes.medicalReports) {
      setError(
        lang === 'ta'
          ? 'அறிக்கையை ஆய்வு செய்யும் முன் நோயாளி தரவு அனுமதியை வழங்கவும்.'
          : 'Please grant patient data consent before uploading and analyzing a medical report.'
      );
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      if (file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')) {
        const textContent = await file.text();
        await onUploadReport({
          fileName: file.name,
          mimeType: 'text/plain',
          textContent,
        });
      } else {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read selected file.'));
          reader.readAsDataURL(file);
        });
        await onUploadReport({
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          base64Data: dataUrl,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Report upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  // Generates a real PNG image canvas of a sample lab slip and submits it to real OCR + Gemini analysis
  const handleRunSampleImageOcr = async () => {
    setError('');
    if (!consent.granted || !consent.scopes.medicalReports) {
      setError(
        lang === 'ta'
          ? 'முதலில் கீழே உள்ள அனுமதி பொத்தானை அழுத்தவும்.'
          : 'Please grant patient consent first before running OCR analysis.'
      );
      return;
    }

    setUploading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 560;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, 860, 520);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('APOLLO DIAGNOSTIC LAB — ELDER CARE REPORT', 48, 72);
      ctx.font = '18px monospace';
      ctx.fillStyle = '#334155';
      const lines = [
        'Patient: Meenakshi Sundaram (72Y / F)   Date: 2026-11-26',
        '------------------------------------------------------------',
        'TEST NAME                  RESULT        REFERENCE RANGE',
        'Fasting Plasma Glucose     128 mg/dL     70 - 99 mg/dL',
        'Vitamin D (25-OH)          19 ng/mL      30 - 100 ng/mL',
        'Serum Potassium            4.3 mEq/L     3.5 - 5.1 mEq/L',
        'LDL Cholesterol            112 mg/dL     < 100 mg/dL (Goal)',
        'TSH (Thyroid Stimulating)  2.4 mIU/L     0.4 - 4.5 mIU/L',
        '------------------------------------------------------------',
        'Note: Discuss results with geriatric physician.',
      ];
      lines.forEach((line, idx) => {
        ctx.fillText(line, 48, 128 + idx * 38);
      });

      const base64Data = canvas.toDataURL('image/png');
      await onUploadReport({
        fileName: 'Test_Lab_Report_Image.png',
        mimeType: 'image/png',
        base64Data,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OCR processing failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Upload Panel */}
      <section className="rounded-xl border border-sky-200 bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {t.agents.medical_report.name}
            </h2>
            <p className="mt-1 max-w-3xl text-base text-slate-600">
              {lang === 'ta'
                ? 'PDF அல்லது புகைப்பட மருத்துவ அறிக்கைகளைப் பதிவேற்றவும். OCR மூலம் எழுத்துக்களைப் படித்து எளிய தமிழ் மற்றும் ஆங்கிலத்தில் விளக்குகிறது.'
                : 'Upload PDF or image medical reports for real OCR text extraction and plain English & Tamil explanations. Never diagnoses or suggests changing medicines.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <label
              className={`flex min-h-[46px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white cursor-pointer whitespace-nowrap shrink-0 ${
                uploading ? 'bg-sky-400' : 'bg-sky-700 hover:bg-sky-800'
              }`}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>
                {uploading
                  ? lang === 'ta'
                    ? 'OCR ஆய்வு நடக்கிறது...'
                    : 'Running OCR & Analysis...'
                  : t.actions.uploadReport}
              </span>
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp,.txt"
                disabled={uploading}
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              disabled={uploading}
              onClick={handleRunSampleImageOcr}
              className="min-h-[46px] whitespace-nowrap shrink-0 rounded-lg border border-sky-300 bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-900 hover:bg-sky-100 disabled:opacity-60 cursor-pointer"
            >
              {lang === 'ta'
                ? 'மாதிரி படத்தை OCR சோதனை செய்'
                : 'Test OCR with Lab Image'}
            </button>
          </div>
        </div>

        {!consent.granted && (
          <div className="mt-4 flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'ta'
                  ? 'மருத்துவ அறிக்கைகளைப் படிக்க நோயாளி தரவு அனுமதி தேவை.'
                  : 'Patient data consent is required before uploading and analyzing reports.'}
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

        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Report History Sidebar */}
        <section className="rounded-xl border border-sky-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">
            {lang === 'ta' ? 'பதிவேற்றப்பட்ட அறிக்கைகள்' : 'Uploaded Reports'}
          </h3>
          <div className="mt-3 space-y-2.5">
            {reports.map((rep) => (
              <button
                key={rep.id}
                type="button"
                onClick={() => setSelectedId(rep.id)}
                className={`w-full rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                  activeReport?.id === rep.id
                    ? 'border-sky-500 bg-sky-50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-slate-900 text-sm">
                  <FileText className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
                  <span className="truncate">{rep.fileName}</span>
                </div>
                <div className="mt-1 text-xs text-slate-500 tabular-nums">
                  {rep.uploadedAt} ·{' '}
                  {rep.isSample ? t.sampleTag : rep.analyzedByModel}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Report Explanation & OCR Output */}
        <section className="rounded-xl border border-sky-200 bg-white p-6 lg:col-span-2">
          {!activeReport ? (
            <div className="py-12 text-center text-slate-600">
              {lang === 'ta'
                ? 'விளக்கத்தைப் பார்க்க ஒரு மருத்துவ அறிக்கையைத் தேர்ந்தெடுக்கவும்.'
                : 'Select or upload a medical report to view its OCR text and plain-language explanation.'}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="text-xs font-medium text-slate-500 tabular-nums">
                    {activeReport.uploadedAt} ·{' '}
                    {activeReport.isSample
                      ? t.sampleTag
                      : `${t.liveAiTag} (${activeReport.analyzedByModel})`}
                  </div>
                  <h3 className="mt-1 text-xl font-bold text-slate-900">
                    {activeReport.fileName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSpeak(
                      lang === 'ta'
                        ? activeReport.summaryTa
                        : activeReport.summaryEn
                    )
                  }
                  className="flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.actions.speak}</span>
                </button>
              </div>

              {/* Mandatory Medical Safety Disclaimer */}
              <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-4 text-sm text-slate-800">
                <div className="font-bold text-sky-950">
                  {lang === 'ta'
                    ? 'மருத்துவ பாதுகாப்பு அறிவிப்பு'
                    : 'Important Medical Safety Notice'}
                </div>
                <p className="mt-1">
                  {lang === 'ta'
                    ? activeReport.disclaimerTa
                    : activeReport.disclaimerEn}
                </p>
              </div>

              {/* Bilingual Plain Summaries */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-4">
                  <div className="text-xs font-semibold text-sky-800">
                    Simple English Summary
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                    {activeReport.summaryEn}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-4">
                  <div className="text-xs font-semibold text-sky-800">
                    எளிய தமிழ் விளக்கம் (Simple Tamil)
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                    {activeReport.summaryTa}
                  </p>
                </div>
              </div>

              {/* Highlighted Values & Terms */}
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  {lang === 'ta'
                    ? 'மருத்துவ சொற்கள் மற்றும் முக்கிய அளவுகள்'
                    : 'Medical Terms Explained & Values to Discuss'}
                </h4>
                <div className="mt-3 space-y-3">
                  {activeReport.terms.map((item, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg border p-4 ${
                        item.discussWithDoctor
                          ? 'border-amber-300 bg-amber-50/40'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-base font-bold text-slate-900">
                          {item.term}
                        </span>
                        <span className="font-mono text-sm font-bold text-sky-900 tabular-nums">
                          {item.observedValue}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {item.referenceNote}
                        {item.discussWithDoctor && (
                          <span className="ml-2 font-semibold text-amber-800">
                            ·{' '}
                            {lang === 'ta'
                              ? 'மருத்துவருடன் விவாதிக்கவும்'
                              : 'Highlight for doctor discussion'}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-slate-800">
                        {lang === 'ta' ? item.simpleTamil : item.simpleEnglish}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Questions for the Doctor */}
              {(activeReport.doctorQuestionsEn.length > 0 ||
                activeReport.doctorQuestionsTa.length > 0) && (
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    {lang === 'ta'
                      ? 'மருத்துவரிடம் கேட்க வேண்டிய கேள்விகள்'
                      : 'Helpful Questions for Your Doctor Visit'}
                  </h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                    {(lang === 'ta'
                      ? activeReport.doctorQuestionsTa
                      : activeReport.doctorQuestionsEn
                    ).map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Verbatim Extracted OCR Text */}
              <div className="border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowOcr((v) => !v)}
                  className="flex items-center gap-2 text-sm font-semibold text-sky-800 hover:text-sky-950 cursor-pointer"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {showOcr
                      ? lang === 'ta'
                        ? 'OCR பிரித்தெடுக்கப்பட்ட உரையை மறை'
                        : 'Hide Extracted OCR Text'
                      : lang === 'ta'
                        ? 'OCR பிரித்தெடுக்கப்பட்ட உரையைக் காட்டு'
                        : 'Show Extracted OCR Text'}
                  </span>
                </button>
                {showOcr && (
                  <pre className="mt-3 max-h-60 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                    {activeReport.ocrText}
                  </pre>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
