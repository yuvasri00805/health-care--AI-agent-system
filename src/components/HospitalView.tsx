import { useState } from 'react';
import {
  CalendarClock,
  Clock,
  BellRing,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { Appointment, HospitalSlot, Language } from '../shared/types.ts';
import { getUiText } from '../i18n/translations.ts';

interface HospitalViewProps {
  lang: Language;
  slots: HospitalSlot[];
  appointments: Appointment[];
  onBookSlot: (slotId: string, notes: string) => Promise<void>;
  onAppointmentAction: (
    id: string,
    action: 'reschedule' | 'cancel' | 'complete' | 'send_reminder',
    newSlotId?: string
  ) => Promise<void>;
}

export function HospitalView({
  lang,
  slots,
  appointments,
  onBookSlot,
  onAppointmentAction,
}: HospitalViewProps) {
  const t = getUiText(lang);
  const [bookingNotes, setBookingNotes] = useState('');
  const [rescheduleTargetId, setRescheduleTargetId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const availableSlots = slots.filter((s) => s.available);

  const estimateSlotWait = (slot: HospitalSlot) =>
    Math.max(
      5,
      Math.round(
        slot.patientsInQueue * slot.avgConsultMinutes * slot.historicalLoadFactor
      )
    );

  const handleBook = async (slotId: string) => {
    setBusyId(slotId);
    try {
      await onBookSlot(slotId, bookingNotes);
      setBookingNotes('');
    } finally {
      setBusyId(null);
    }
  };

  const handleRescheduleConfirm = async (apptId: string, newSlotId: string) => {
    setBusyId(apptId);
    try {
      await onAppointmentAction(apptId, 'reschedule', newSlotId);
      setRescheduleTargetId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-sky-200 bg-white p-6">
        <h2 className="text-2xl font-bold text-slate-900">
          {t.agents.hospital_mgmt.name}
        </h2>
        <p className="mt-1 text-base text-slate-600">
          {lang === 'ta'
            ? 'மருத்துவமனை சந்திப்புகளை பதிவு செய்யவும், காத்திருப்பு நேரத்தை அறியவும், மற்றும் சந்திப்புகளை மாற்றவும்.'
            : 'Book available hospital slots, review predicted waiting times calculated from sample clinic queue data, send reminders, or reschedule.'}
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Booked Appointments */}
        <section className="rounded-xl border border-sky-200 bg-white p-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <CalendarClock className="h-5 w-5 text-sky-700" aria-hidden="true" />
            <h3 className="text-lg font-bold text-slate-900">
              {lang === 'ta' ? 'உங்கள் மருத்துவ சந்திப்புகள்' : 'Managed Appointments'}
            </h3>
          </div>

          <div className="mt-4 space-y-4">
            {appointments.map((appt) => (
              <div
                key={appt.id}
                className="rounded-lg border border-slate-200 bg-sky-50/40 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-base font-bold text-slate-900">
                      {appt.doctorName}
                    </div>
                    <div className="text-sm text-slate-600">
                      {appt.department} · {appt.hospital}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-bold text-sky-900 tabular-nums">
                      {appt.date} · {appt.time}
                    </div>
                    <div className="text-xs font-semibold capitalize text-slate-600">
                      {appt.status}
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-md border border-sky-100 bg-white p-3 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-slate-900 tabular-nums">
                    <Clock className="h-4 w-4 text-sky-700" aria-hidden="true" />
                    <span>
                      {lang === 'ta'
                        ? `கணிக்கப்பட்ட காத்திருப்பு: ~${appt.estimatedWaitMinutes} நிமிடங்கள்`
                        : `Predicted Wait Time: ~${appt.estimatedWaitMinutes} minutes`}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {appt.waitBasisNote}
                  </div>
                </div>

                {appt.notes && (
                  <p className="mt-2.5 text-sm text-slate-700">{appt.notes}</p>
                )}

                {(appt.status === 'scheduled' || appt.status === 'rescheduled') && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === appt.id}
                      onClick={() => onAppointmentAction(appt.id, 'send_reminder')}
                      className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-3.5 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-50 cursor-pointer"
                    >
                      <BellRing className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {appt.reminderSent
                          ? lang === 'ta'
                            ? 'நினைவூட்டல் அனுப்பப்பட்டது'
                            : 'Resend Reminder'
                          : t.actions.sendReminder}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setRescheduleTargetId(
                          rescheduleTargetId === appt.id ? null : appt.id
                        )
                      }
                      className="flex min-h-[42px] items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-sky-800 cursor-pointer"
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      <span>{t.actions.reschedule}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onAppointmentAction(appt.id, 'complete')}
                      className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{lang === 'ta' ? 'முடிந்தது' : 'Complete'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onAppointmentAction(appt.id, 'cancel')}
                      className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{lang === 'ta' ? 'ரத்து செய்' : 'Cancel'}</span>
                    </button>
                  </div>
                )}

                {rescheduleTargetId === appt.id && (
                  <div className="mt-4 border-t border-sky-200 pt-3">
                    <div className="text-sm font-semibold text-slate-900">
                      {lang === 'ta'
                        ? 'புதிய நேரத்தைத் தேர்ந்தெடுக்கவும்:'
                        : 'Select a new available slot:'}
                    </div>
                    <div className="mt-2 space-y-2">
                      {availableSlots.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No other open slots available right now.
                        </p>
                      ) : (
                        availableSlots.map((slot) => (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => handleRescheduleConfirm(appt.id, slot.id)}
                            className="flex w-full items-center justify-between rounded-lg border border-sky-200 bg-white px-3.5 py-2.5 text-left text-sm hover:bg-sky-50 cursor-pointer"
                          >
                            <span>
                              <span className="font-semibold text-slate-900">
                                {slot.doctorName}
                              </span>{' '}
                              · {slot.date} {slot.time}
                            </span>
                            <span className="font-mono text-xs font-semibold text-sky-800 tabular-nums">
                              ~{estimateSlotWait(slot)} min wait
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Available Slots & Wait Time Estimator */}
        <section className="rounded-xl border border-sky-200 bg-white p-6">
          <h3 className="text-lg font-bold text-slate-900">
            {lang === 'ta'
              ? 'காலியாக உள்ள மருத்துவமனை நேரங்கள்'
              : 'Available Appointment Slots'}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {lang === 'ta'
              ? 'மாதிரி வரிசை தரவின் அடிப்படையில் காத்திருப்பு நேரம் கணிக்கப்படுகிறது.'
              : 'Estimated waiting times are computed from sample clinic queue and consultation load data.'}
          </p>

          <div className="mt-4">
            <label className="block text-sm font-semibold text-slate-700">
              {lang === 'ta' ? 'சந்திப்புக்கான காரணம் / குறிப்பு' : 'Visit Reason / Notes (Optional)'}
            </label>
            <input
              type="text"
              value={bookingNotes}
              onChange={(e) => setBookingNotes(e.target.value)}
              placeholder="e.g., Bring recent HbA1c blood panel"
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div className="mt-4 space-y-3">
            {availableSlots.length === 0 ? (
              <div className="rounded-lg border border-dashed border-sky-200 p-6 text-center text-sm text-slate-600">
                {lang === 'ta'
                  ? 'தற்போது காலியான நேரங்கள் அனைத்தும் முன்பதிவு செய்யப்பட்டுள்ளன.'
                  : 'All sample appointment slots are currently booked.'}
              </div>
            ) : (
              availableSlots.map((slot) => {
                const waitMins = estimateSlotWait(slot);
                return (
                  <div
                    key={slot.id}
                    className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="text-base font-bold text-slate-900">
                        {slot.doctorName}
                      </div>
                      <div className="text-sm text-slate-600">
                        {slot.department} · {slot.hospital}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                        <span className="font-mono font-semibold text-sky-900">
                          {slot.date} · {slot.time}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {slot.patientsInQueue}{' '}
                          {lang === 'ta' ? 'நோயாளிகள் வரிசையில்' : 'in sample queue'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-sky-800">
                          ~{waitMins} {lang === 'ta' ? 'நிமிட காத்திருப்பு' : 'min est. wait'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === slot.id}
                      onClick={() => handleBook(slot.id)}
                      className="min-h-[44px] whitespace-nowrap shrink-0 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
                    >
                      {t.actions.bookSlot}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
