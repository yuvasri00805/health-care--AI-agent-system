import { PhoneCall, AlertTriangle, X, Ambulance, UserCheck } from 'lucide-react';
import type { Language, PatientProfile } from '../shared/types.ts';

interface EmergencyModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  patient: PatientProfile;
  onSpeakEmergencyInfo: () => void;
}

export function EmergencyModal({
  open,
  onClose,
  lang,
  patient,
  onSpeakEmergencyInfo,
}: EmergencyModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-xl rounded-xl border border-red-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="emergency-modal-title"
                className="text-xl font-bold text-slate-900"
              >
                {lang === 'ta'
                  ? 'அவசர தொடர்பு மற்றும் மருத்துவ விவரம்'
                  : 'Emergency Contacts & Critical Info'}
              </h2>
              <p className="text-sm text-slate-600">
                {lang === 'ta'
                  ? 'உடனடி உதவிக்கு கீழே உள்ள எண்களைத் தொடவும்'
                  : 'Tap any number below for immediate assistance'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ta' ? 'மூடு' : 'Close'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <a
            href={`tel:${patient.emergencyAmbulance}`}
            className="flex min-h-[56px] items-center justify-between rounded-xl bg-red-600 px-5 py-3.5 text-white hover:bg-red-700"
          >
            <div className="flex items-center gap-3">
              <Ambulance className="h-6 w-6 shrink-0" aria-hidden="true" />
              <div>
                <div className="text-base font-bold">
                  {lang === 'ta' ? 'அவசர ஆம்புலன்ஸ் (108)' : 'Emergency Ambulance (108)'}
                </div>
                <div className="text-xs text-red-100">
                  {lang === 'ta' ? '24/7 அவசர மருத்துவ சேவை' : '24/7 National Emergency Response'}
                </div>
              </div>
            </div>
            <span className="font-mono text-lg font-bold tabular-nums">
              {patient.emergencyAmbulance}
            </span>
          </a>

          <a
            href={`tel:${patient.caregiverPhone.replace(/\s+/g, '')}`}
            className="flex min-h-[56px] items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-5 py-3.5 text-slate-900 hover:bg-sky-100"
          >
            <div className="flex items-center gap-3">
              <UserCheck className="h-6 w-6 shrink-0 text-sky-700" aria-hidden="true" />
              <div>
                <div className="text-base font-semibold">
                  {patient.caregiverName}
                </div>
                <div className="text-sm text-slate-600">
                  {lang === 'ta' ? patient.caregiverRelationTa : patient.caregiverRelationEn}
                </div>
              </div>
            </div>
            <span className="font-mono text-sm font-semibold text-sky-800 tabular-nums">
              {patient.caregiverPhone}
            </span>
          </a>

          <a
            href={`tel:${patient.emergencyHospitalPhone.replace(/\s+/g, '')}`}
            className="flex min-h-[56px] items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-slate-900 hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <PhoneCall className="h-6 w-6 shrink-0 text-sky-700" aria-hidden="true" />
              <div>
                <div className="text-base font-semibold">
                  {patient.primaryHospital}
                </div>
                <div className="text-sm text-slate-600">{patient.primaryDoctor}</div>
              </div>
            </div>
            <span className="font-mono text-sm font-semibold text-slate-800 tabular-nums">
              {patient.emergencyHospitalPhone}
            </span>
          </a>
        </div>

        <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
          <div className="font-semibold text-slate-900">
            {lang === 'ta'
              ? 'மருத்துவக் குழுவினருக்கான முக்கிய தகவல்'
              : 'Essential Patient Summary for Responders'}
          </div>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            <div>
              <span className="text-slate-500">
                {lang === 'ta' ? 'பெயர் / வயது:' : 'Patient:'}
              </span>{' '}
              <span className="font-medium">
                {lang === 'ta' ? patient.nameTa : patient.nameEn} ({patient.age})
              </span>
            </div>
            <div>
              <span className="text-slate-500">
                {lang === 'ta' ? 'இரத்த வகை:' : 'Blood Group:'}
              </span>{' '}
              <span className="font-semibold text-red-700">{patient.bloodGroup}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">
                {lang === 'ta' ? 'ஒவ்வாமை (Allergies):' : 'Allergies:'}
              </span>{' '}
              <span className="font-semibold text-red-700">
                {(lang === 'ta' ? patient.allergiesTa : patient.allergiesEn).join(', ')}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onSpeakEmergencyInfo}
            className="min-h-[44px] rounded-lg border border-sky-300 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer"
          >
            {lang === 'ta' ? 'குரலில் வாசிக்கவும்' : 'Read Emergency Info Aloud'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            {lang === 'ta' ? 'மூடு' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
