import { useState, useRef } from 'react';
import { Mic, MicOff, Volume2, Square, X } from 'lucide-react';
import type { HealthcareAppState, Language } from '../shared/types.ts';
import {
  startVoiceCommandListener,
  type SpeechRecognitionHandle,
} from '../utils/speech.ts';

interface VoiceAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  state: HealthcareAppState;
  isSpeaking: boolean;
  onSpeak: (text: string) => void;
  onStopSpeaking: () => void;
  onNavigate: (tab: string) => void;
}

export function VoiceAssistantDrawer({
  open,
  onClose,
  lang,
  state,
  isSpeaking,
  onSpeak,
  onStopSpeaking,
  onNavigate,
}: VoiceAssistantDrawerProps) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const listenerRef = useRef<SpeechRecognitionHandle | null>(null);

  if (!open) return null;

  const buildMedicinesSpeech = (): string => {
    const pending = state.reminders.filter((r) => !r.completed);
    if (pending.length === 0) {
      return lang === 'ta'
        ? 'இன்றைய அனைத்து மருந்து, உணவு மற்றும் குடிநீர் நினைவூட்டல்களும் முடிந்துவிட்டன.'
        : 'All medicine, food, and hydration reminders for today are completed.';
    }
    const listText = pending
      .slice(0, 4)
      .map((r) =>
        lang === 'ta'
          ? `${r.time} மணிக்கு ${r.titleTa}`
          : `${r.titleEn} at ${r.time}`
      )
      .join(lang === 'ta' ? ', ' : '; ');

    return lang === 'ta'
      ? `இன்று மீதமுள்ள ${pending.length} பணிகள்: ${listText}.`
      : `You have ${pending.length} upcoming care reminders today: ${listText}.`;
  };

  const buildAppointmentSpeech = (): string => {
    const nextAppt = state.appointments.find(
      (a) => a.status === 'scheduled' || a.status === 'rescheduled'
    );
    if (!nextAppt) {
      return lang === 'ta'
        ? 'தற்போது வரவிருக்கும் மருத்துவமனை சந்திப்புகள் எதுவும் இல்லை.'
        : 'There are no upcoming hospital appointments scheduled right now.';
    }
    return lang === 'ta'
      ? `உங்கள் அடுத்த மருத்துவ சந்திப்பு ${nextAppt.date} அன்று ${nextAppt.time} மணிக்கு ${nextAppt.doctorName} உடன் உள்ளது. கணிக்கப்பட்ட காத்திருப்பு நேரம் சுமார் ${nextAppt.estimatedWaitMinutes} நிமிடங்கள்.`
      : `Your next hospital visit is with ${nextAppt.doctorName} on ${nextAppt.date} at ${nextAppt.time}. Estimated waiting time is around ${nextAppt.estimatedWaitMinutes} minutes.`;
  };

  const buildVaccineSpeech = (): string => {
    const upcoming = state.vaccinations.filter((v) => v.status !== 'completed');
    if (upcoming.length === 0) {
      return lang === 'ta'
        ? 'அனைத்து பதிவு செய்யப்பட்ட தடுப்பூசிகளும் போடப்பட்டுவிட்டன.'
        : 'All tracked vaccinations are marked completed.';
    }
    const first = upcoming[0];
    return lang === 'ta'
      ? `அடுத்த தடுப்பூசி: ${first.vaccineNameTa}, தேதி ${first.dueDate}, இடம் ${first.clinic}.`
      : `Your next vaccination is ${first.vaccineNameEn}, due on ${first.dueDate} at ${first.clinic}.`;
  };

  const buildDailySummarySpeech = (): string => {
    const completed = state.reminders.filter((r) => r.completed).length;
    const total = state.reminders.length;
    const nextAppt = state.appointments.find(
      (a) => a.status === 'scheduled' || a.status === 'rescheduled'
    );
    const pendingVac = state.vaccinations.filter((v) => v.status !== 'completed').length;
    return lang === 'ta'
      ? `வணக்கம் ${state.patient.nameTa}. இன்று ${total} பராமரிப்பு பணிகளில் ${completed} முடிந்துள்ளன. ${
          nextAppt
            ? `அடுத்த மருத்துவ சந்திப்பு ${nextAppt.date} அன்று ${nextAppt.time} மணிக்கு.`
            : ''
        } ${pendingVac} தடுப்பூசிகள் வரவிருக்கின்றன.`
      : `Hello ${state.patient.nameEn}. You have completed ${completed} of ${total} care tasks today. ${
          nextAppt
            ? `Your next appointment is on ${nextAppt.date} at ${nextAppt.time} with an estimated wait of ${nextAppt.estimatedWaitMinutes} minutes.`
            : ''
        } You have ${pendingVac} pending or upcoming vaccinations.`;
  };

  const handleVoiceCommand = (spokenText: string) => {
    setTranscript(spokenText);
    const lower = spokenText.toLowerCase();
    let answer = '';

    if (
      lower.includes('medicine') ||
      lower.includes('pill') ||
      lower.includes('water') ||
      lower.includes('food') ||
      lower.includes('மருந்து') ||
      lower.includes('தண்ணீர்')
    ) {
      answer = buildMedicinesSpeech();
      onNavigate('elderly-care');
    } else if (
      lower.includes('appointment') ||
      lower.includes('hospital') ||
      lower.includes('doctor') ||
      lower.includes('மருத்துவ') ||
      lower.includes('சந்திப்பு')
    ) {
      answer = buildAppointmentSpeech();
      onNavigate('hospital');
    } else if (
      lower.includes('vaccine') ||
      lower.includes('vaccination') ||
      lower.includes('flu') ||
      lower.includes('தடுப்பூசி')
    ) {
      answer = buildVaccineSpeech();
      onNavigate('vaccinations');
    } else if (lower.includes('report') || lower.includes('அறிக்கை')) {
      const latest = state.reports[0];
      answer = latest
        ? lang === 'ta'
          ? latest.summaryTa
          : latest.summaryEn
        : lang === 'ta'
          ? 'மருத்துவ அறிக்கைகள் எதுவும் இல்லை.'
          : 'No medical reports uploaded yet.';
      onNavigate('reports');
    } else {
      answer = buildDailySummarySpeech();
    }

    setReply(answer);
    onSpeak(answer);
  };

  const toggleMicrophone = () => {
    setErrorMsg('');
    if (listening) {
      listenerRef.current?.stop();
      setListening(false);
      return;
    }

    setListening(true);
    listenerRef.current = startVoiceCommandListener(
      lang,
      (text) => handleVoiceCommand(text),
      (err) => {
        setErrorMsg(err);
        setListening(false);
      },
      () => setListening(false)
    );
  };

  const quickButtons = [
    {
      label: lang === 'ta' ? 'இன்றைய சுருக்கத்தை வாசிக்கவும்' : 'Read Daily Healthcare Summary',
      text: buildDailySummarySpeech,
    },
    {
      label: lang === 'ta' ? 'மீதமுள்ள மருந்து & தண்ணீர் நேரம்' : 'Read Remaining Medicines & Water',
      text: buildMedicinesSpeech,
    },
    {
      label: lang === 'ta' ? 'அடுத்த மருத்துவமனை சந்திப்பு' : 'Read Next Hospital Appointment',
      text: buildAppointmentSpeech,
    },
    {
      label: lang === 'ta' ? 'அடுத்த தடுப்பூசி தகவல்' : 'Read Next Vaccination Due',
      text: buildVaccineSpeech,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-assistant-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
    >
      <div className="w-full max-w-xl rounded-xl border border-sky-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="voice-assistant-title"
              className="text-xl font-bold text-slate-900"
            >
              {lang === 'ta'
                ? 'தமிழ் & ஆங்கில குரல் உதவியாளர்'
                : 'Tamil & English Voice Assistant'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {lang === 'ta'
                ? 'பேச மைக்ரோஃபோனை அழுத்தவும் அல்லது கீழே உள்ள பெரிய பொத்தான்களைத் தொடவும்.'
                : 'Tap the microphone to ask a question, or tap any large prompt below.'}
            </p>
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

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={toggleMicrophone}
            className={`flex min-h-[48px] items-center gap-2.5 rounded-lg px-5 py-3 text-base font-semibold transition-colors cursor-pointer ${
              listening
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-sky-700 text-white hover:bg-sky-800'
            }`}
          >
            {listening ? (
              <MicOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Mic className="h-5 w-5" aria-hidden="true" />
            )}
            <span>
              {listening
                ? lang === 'ta'
                  ? 'கேட்பதை நிறுத்து'
                  : 'Stop Listening'
                : lang === 'ta'
                  ? 'குரலில் பேசவும்'
                  : 'Speak Command'}
            </span>
          </button>

          {isSpeaking && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="flex min-h-[48px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'ta' ? 'குரலை நிறுத்து' : 'Stop Voice'}</span>
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            {errorMsg}
          </div>
        )}

        {(transcript || reply) && (
          <div className="mt-4 space-y-2 rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-sm">
            {transcript && (
              <div className="text-slate-600">
                <span className="font-semibold text-slate-800">
                  {lang === 'ta' ? 'நீங்கள் கேட்டது:' : 'You asked:'}
                </span>{' '}
                “{transcript}”
              </div>
            )}
            {reply && (
              <div className="text-base font-medium leading-relaxed text-slate-900">
                {reply}
              </div>
            )}
          </div>
        )}

        <div className="mt-5">
          <div className="mb-2.5 text-sm font-semibold text-slate-700">
            {lang === 'ta'
              ? 'எளிய குரல் கட்டளைகள் (ஒரு தட்டு)'
              : 'One-Tap Voice Readouts'}
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {quickButtons.map((btn, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  const text = btn.text();
                  setReply(text);
                  onSpeak(text);
                }}
                className="flex min-h-[50px] items-center gap-2.5 rounded-xl border border-sky-200 bg-white px-4 py-3 text-left text-sm font-semibold text-sky-900 hover:bg-sky-50 cursor-pointer"
              >
                <Volume2 className="h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
                <span>{btn.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
