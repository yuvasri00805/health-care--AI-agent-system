import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { createInitialSeedState } from './server/seedData.ts';
import type {
  AgentWorkflowRun,
  Appointment,
  CareReminder,
  CaregiverNote,
  HealthcareAppState,
  MedicalReport,
  SmartNotification,
  VaccinationRecord,
} from './src/shared/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.resolve(DATA_DIR, 'healthcare-state.json');

if (!STATE_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid state file path configuration');
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadState(): HealthcareAppState {
  ensureDataDir();
  if (!fs.existsSync(STATE_FILE)) {
    const seed = createInitialSeedState();
    saveState(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as HealthcareAppState;
    return parsed;
  } catch {
    const seed = createInitialSeedState();
    saveState(seed);
    return seed;
  }
}

function saveState(state: HealthcareAppState): void {
  ensureDataDir();
  const tmpFile = path.resolve(DATA_DIR, `healthcare-state.${Date.now()}.tmp`);
  if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp state path');
  }
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STATE_FILE);
}

function calculateEstimatedWait(
  patientsInQueue: number,
  avgConsultMinutes: number,
  historicalLoadFactor: number
): { minutes: number; note: string } {
  const minutes = Math.max(5, Math.round(patientsInQueue * avgConsultMinutes * historicalLoadFactor));
  const note = `Sample queue model: ${patientsInQueue} patients ahead × ${avgConsultMinutes} min avg × ${historicalLoadFactor.toFixed(2)} clinic load factor`;
  return { minutes, note };
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // Load persisted state
  app.get('/api/state', (_req, res) => {
    const state = loadState();
    res.json(state);
  });

  // Update patient data consent
  app.post('/api/consent', (req, res) => {
    const { granted, grantedBy, scopes } = req.body as {
      granted?: boolean;
      grantedBy?: string;
      scopes?: Partial<HealthcareAppState['consent']['scopes']>;
    };

    if (typeof granted !== 'boolean') {
      res.status(400).json({ error: 'Consent granted boolean is required.' });
      return;
    }

    const state = loadState();
    state.consent = {
      granted,
      grantedBy:
        typeof grantedBy === 'string' && grantedBy.trim()
          ? grantedBy.trim().slice(0, 120)
          : state.consent.grantedBy,
      updatedAt: new Date().toISOString(),
      scopes: {
        elderlyCare: scopes?.elderlyCare ?? state.consent.scopes.elderlyCare,
        hospitalManagement:
          scopes?.hospitalManagement ?? state.consent.scopes.hospitalManagement,
        medicalReports:
          scopes?.medicalReports ?? state.consent.scopes.medicalReports,
        vaccinations: scopes?.vaccinations ?? state.consent.scopes.vaccinations,
      },
    };
    saveState(state);
    res.json(state);
  });

  // Elderly Care Agent: Add reminder
  app.post('/api/reminders', (req, res) => {
    const body = req.body as Partial<CareReminder>;
    if (!body.titleEn || !body.date || !body.time || !body.category) {
      res.status(400).json({ error: 'Category, title, date, and time are required.' });
      return;
    }
    if (!['medicine', 'food', 'water'].includes(body.category)) {
      res.status(400).json({ error: 'Invalid reminder category.' });
      return;
    }

    const state = loadState();
    const newReminder: CareReminder = {
      id: createId('rem'),
      category: body.category,
      titleEn: String(body.titleEn).trim().slice(0, 140),
      titleTa: String(body.titleTa || body.titleEn).trim().slice(0, 180),
      instructionsEn: String(body.instructionsEn || 'Follow daily care schedule.').trim().slice(0, 300),
      instructionsTa: String(body.instructionsTa || body.instructionsEn || 'தினசரி பராமரிப்பு அட்டவணையைப் பின்பற்றவும்.').trim().slice(0, 300),
      date: String(body.date).slice(0, 10),
      time: String(body.time).slice(0, 5),
      completed: false,
      completedAt: null,
      voiceNotified: false,
      source: 'user',
    };

    state.reminders.push(newReminder);
    state.reminders.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

    state.notifications.unshift({
      id: createId('notif'),
      agentId: 'elderly_care',
      titleEn: `New ${newReminder.category} reminder added`,
      titleTa: `புதிய நினைவூட்டல் சேர்க்கப்பட்டது: ${newReminder.titleTa}`,
      messageEn: `${newReminder.titleEn} scheduled for ${newReminder.date} at ${newReminder.time}.`,
      messageTa: `${newReminder.titleTa} — ${newReminder.date} அன்று ${newReminder.time} மணிக்கு அமைக்கப்பட்டது.`,
      severity: 'info',
      createdAt: new Date().toISOString(),
      read: false,
      requiresApproval: false,
      approvalStatus: 'none',
    });

    saveState(state);
    res.json(state);
  });

  // Elderly Care Agent: Toggle / Update reminder
  app.patch('/api/reminders/:id', (req, res) => {
    const { id } = req.params;
    const { completed, voiceNotified } = req.body as {
      completed?: boolean;
      voiceNotified?: boolean;
    };

    const state = loadState();
    const target = state.reminders.find((r) => r.id === id);
    if (!target) {
      res.status(404).json({ error: 'Reminder not found.' });
      return;
    }

    if (typeof completed === 'boolean') {
      target.completed = completed;
      target.completedAt = completed ? new Date().toISOString() : null;
    }
    if (typeof voiceNotified === 'boolean') {
      target.voiceNotified = voiceNotified;
    }

    saveState(state);
    res.json(state);
  });

  // Elderly Care Agent: Delete reminder
  app.delete('/api/reminders/:id', (req, res) => {
    const { id } = req.params;
    const state = loadState();
    state.reminders = state.reminders.filter((r) => r.id !== id);
    saveState(state);
    res.json(state);
  });

  // Hospital Management Agent: Book new appointment from slot
  app.post('/api/appointments', (req, res) => {
    const { slotId, notes } = req.body as { slotId?: string; notes?: string };
    if (!slotId) {
      res.status(400).json({ error: 'Please select an available hospital slot.' });
      return;
    }

    const state = loadState();
    const slot = state.slots.find((s) => s.id === slotId);
    if (!slot || !slot.available) {
      res.status(400).json({ error: 'Selected appointment slot is no longer available.' });
      return;
    }

    slot.available = false;
    const wait = calculateEstimatedWait(
      slot.patientsInQueue,
      slot.avgConsultMinutes,
      slot.historicalLoadFactor
    );

    const appt: Appointment = {
      id: createId('appt'),
      hospital: slot.hospital,
      department: slot.department,
      doctorName: slot.doctorName,
      date: slot.date,
      time: slot.time,
      estimatedWaitMinutes: wait.minutes,
      waitBasisNote: wait.note,
      status: 'scheduled',
      reminderSent: true,
      notes: String(notes || 'Routine patient follow-up').trim().slice(0, 300),
      slotId: slot.id,
    };

    state.appointments.unshift(appt);
    state.notifications.unshift({
      id: createId('notif'),
      agentId: 'hospital_mgmt',
      titleEn: `Appointment Booked: ${appt.doctorName}`,
      titleTa: `மருத்துவ சந்திப்பு பதிவு செய்யப்பட்டது: ${appt.doctorName}`,
      messageEn: `${appt.department} on ${appt.date} at ${appt.time}. Estimated wait: ~${appt.estimatedWaitMinutes} mins.`,
      messageTa: `${appt.date} அன்று ${appt.time} மணிக்கு ${appt.department}. கணிக்கப்பட்ட காத்திருப்பு: ~${appt.estimatedWaitMinutes} நிமிடங்கள்.`,
      severity: 'info',
      createdAt: new Date().toISOString(),
      read: false,
      requiresApproval: false,
      approvalStatus: 'none',
    });

    saveState(state);
    res.json(state);
  });

  // Hospital Management Agent: Reschedule, remind, or cancel appointment
  app.patch('/api/appointments/:id', (req, res) => {
    const { id } = req.params;
    const { newSlotId, action } = req.body as {
      newSlotId?: string;
      action?: 'reschedule' | 'cancel' | 'complete' | 'send_reminder';
    };

    const state = loadState();
    const appt = state.appointments.find((a) => a.id === id);
    if (!appt) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }

    if (action === 'reschedule') {
      if (!newSlotId) {
        res.status(400).json({ error: 'Please select a new slot to reschedule.' });
        return;
      }
      const nextSlot = state.slots.find((s) => s.id === newSlotId && s.available);
      if (!nextSlot) {
        res.status(400).json({ error: 'Selected new slot is unavailable.' });
        return;
      }
      if (appt.slotId) {
        const oldSlot = state.slots.find((s) => s.id === appt.slotId);
        if (oldSlot) oldSlot.available = true;
      }
      nextSlot.available = false;
      const wait = calculateEstimatedWait(
        nextSlot.patientsInQueue,
        nextSlot.avgConsultMinutes,
        nextSlot.historicalLoadFactor
      );
      appt.hospital = nextSlot.hospital;
      appt.department = nextSlot.department;
      appt.doctorName = nextSlot.doctorName;
      appt.date = nextSlot.date;
      appt.time = nextSlot.time;
      appt.estimatedWaitMinutes = wait.minutes;
      appt.waitBasisNote = wait.note;
      appt.status = 'rescheduled';
      appt.slotId = nextSlot.id;

      state.notifications.unshift({
        id: createId('notif'),
        agentId: 'hospital_mgmt',
        titleEn: `Appointment Rescheduled to ${appt.date} ${appt.time}`,
        titleTa: `மருத்துவ சந்திப்பு ${appt.date} ${appt.time}க்கு மாற்றப்பட்டது`,
        messageEn: `Updated slot with ${appt.doctorName}. New predicted wait time: ~${appt.estimatedWaitMinutes} mins.`,
        messageTa: `${appt.doctorName} உடனான சந்திப்பு மாற்றப்பட்டது. புதிய காத்திருப்பு நேரம்: ~${appt.estimatedWaitMinutes} நிமிடங்கள்.`,
        severity: 'info',
        createdAt: new Date().toISOString(),
        read: false,
        requiresApproval: false,
        approvalStatus: 'none',
      });
    } else if (action === 'cancel') {
      appt.status = 'cancelled';
      if (appt.slotId) {
        const oldSlot = state.slots.find((s) => s.id === appt.slotId);
        if (oldSlot) oldSlot.available = true;
      }
    } else if (action === 'complete') {
      appt.status = 'completed';
    } else if (action === 'send_reminder') {
      appt.reminderSent = true;
      state.notifications.unshift({
        id: createId('notif'),
        agentId: 'hospital_mgmt',
        titleEn: `Appointment Reminder Sent`,
        titleTa: `சந்திப்பு நினைவூட்டல் அனுப்பப்பட்டது`,
        messageEn: `Reminder sent for ${appt.doctorName} on ${appt.date} at ${appt.time} (est. wait ${appt.estimatedWaitMinutes} min).`,
        messageTa: `${appt.date} அன்று ${appt.time} மணிக்கு ${appt.doctorName} சந்திப்பிற்கான நினைவூட்டல் அனுப்பப்பட்டது.`,
        severity: 'info',
        createdAt: new Date().toISOString(),
        read: false,
        requiresApproval: false,
        approvalStatus: 'none',
      });
    }

    saveState(state);
    res.json(state);
  });

  // Vaccination Agent: Add record
  app.post('/api/vaccinations', (req, res) => {
    const body = req.body as Partial<VaccinationRecord>;
    if (!body.vaccineNameEn || !body.dueDate) {
      res.status(400).json({ error: 'Vaccine name and due date are required.' });
      return;
    }

    const state = loadState();
    const vac: VaccinationRecord = {
      id: createId('vac'),
      vaccineNameEn: String(body.vaccineNameEn).trim().slice(0, 140),
      vaccineNameTa: String(body.vaccineNameTa || body.vaccineNameEn).trim().slice(0, 180),
      doseLabel: String(body.doseLabel || 'Scheduled Dose').trim().slice(0, 80),
      dueDate: String(body.dueDate).slice(0, 10),
      administeredDate: body.status === 'completed' ? String(body.dueDate).slice(0, 10) : null,
      status:
        body.status === 'completed' || body.status === 'upcoming' || body.status === 'pending'
          ? body.status
          : 'upcoming',
      clinic: String(body.clinic || state.patient.primaryHospital).trim().slice(0, 160),
      reminderSent: false,
      notesEn: String(body.notesEn || 'Tracked by Vaccination Agent.').trim().slice(0, 260),
      notesTa: String(body.notesTa || 'தடுப்பூசி முகவரால் கண்காணிக்கப்படுகிறது.').trim().slice(0, 260),
    };

    state.vaccinations.push(vac);
    saveState(state);
    res.json(state);
  });

  // Vaccination Agent: Mark completed or send advance reminder
  app.patch('/api/vaccinations/:id', (req, res) => {
    const { id } = req.params;
    const { action } = req.body as { action?: 'complete' | 'send_reminder' };
    const state = loadState();
    const vac = state.vaccinations.find((v) => v.id === id);
    if (!vac) {
      res.status(404).json({ error: 'Vaccination record not found.' });
      return;
    }

    if (action === 'complete') {
      vac.status = 'completed';
      vac.administeredDate = new Date().toISOString().slice(0, 10);
      state.notifications.unshift({
        id: createId('notif'),
        agentId: 'vaccination',
        titleEn: `Vaccination Recorded: ${vac.vaccineNameEn}`,
        titleTa: `தடுப்பூசி பதிவு செய்யப்பட்டது: ${vac.vaccineNameTa}`,
        messageEn: `${vac.vaccineNameEn} (${vac.doseLabel}) marked completed on ${vac.administeredDate}.`,
        messageTa: `${vac.vaccineNameTa} (${vac.doseLabel}) ${vac.administeredDate} அன்று போடப்பட்டதாகப் பதிவு செய்யப்பட்டது.`,
        severity: 'info',
        createdAt: new Date().toISOString(),
        read: false,
        requiresApproval: false,
        approvalStatus: 'none',
      });
    } else if (action === 'send_reminder') {
      vac.reminderSent = true;
      state.notifications.unshift({
        id: createId('notif'),
        agentId: 'vaccination',
        titleEn: `Advance Vaccine Reminder Sent`,
        titleTa: `முன் தடுப்பூசி நினைவூட்டல் அனுப்பப்பட்டது`,
        messageEn: `Advance reminder sent for ${vac.vaccineNameEn} scheduled on ${vac.dueDate} at ${vac.clinic}.`,
        messageTa: `${vac.dueDate} அன்று ${vac.clinic} இல் போட வேண்டிய ${vac.vaccineNameTa} தடுப்பூசிக்கான முன் நினைவூட்டல் அனுப்பப்பட்டது.`,
        severity: 'info',
        createdAt: new Date().toISOString(),
        read: false,
        requiresApproval: false,
        approvalStatus: 'none',
      });
    }

    saveState(state);
    res.json(state);
  });

  // Medical Report Agent: Real OCR + Bilingual English & Tamil Explanation via Gemini
  app.post('/api/reports/analyze', async (req, res) => {
    const state = loadState();
    if (!state.consent.granted || !state.consent.scopes.medicalReports) {
      res.status(403).json({
        error:
          'Patient consent for Medical Report analysis is required before processing uploaded documents.',
      });
      return;
    }

    const { fileName, mimeType, base64Data, textContent } = req.body as {
      fileName?: string;
      mimeType?: string;
      base64Data?: string;
      textContent?: string;
    };

    if (!fileName || (!base64Data && !textContent)) {
      res.status(400).json({ error: 'Please upload a PDF, image, or text medical report.' });
      return;
    }

    const allowedMimeTypes = new Set([
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'text/plain',
    ]);
    const resolvedMime = (mimeType || 'application/octet-stream').toLowerCase();
    if (!allowedMimeTypes.has(resolvedMime)) {
      res.status(400).json({
        error: 'Supported formats are PDF, PNG, JPG, WEBP, and TXT medical reports.',
      });
      return;
    }

    try {
      const ai = getGeminiClient();
      const promptText = `You are the Medical Report Agent in an elderly patient care dashboard.
Perform TWO clear steps on the attached medical report:
1. Extract the exact visible text verbatim (OCR) into "ocrText". If parts are unreadable, state "[unreadable]" rather than guessing.
2. Explain the report in warm, clear, simple everyday English and Tamil (தமிழ்) for an elderly patient and family caregiver, and highlight key values to discuss with their doctor.

CRITICAL SAFETY RULES:
- NEVER diagnose any disease or condition.
- NEVER recommend starting, stopping, or changing any medicine or dosage.
- Always frame highlighted items strictly as neutral questions or observations to discuss with their licensed doctor.`;

      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      if (resolvedMime === 'text/plain' && textContent) {
        parts.push({ text: `RAW REPORT TEXT:\n${textContent}\n\n${promptText}` });
      } else if (base64Data) {
        const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
        parts.push({
          inlineData: {
            mimeType: resolvedMime === 'image/jpg' ? 'image/jpeg' : resolvedMime,
            data: cleanBase64,
          },
        });
        parts.push({ text: promptText });
      } else {
        res.status(400).json({ error: 'Invalid report file payload.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction:
            'You are a careful medical-literacy educator. Extract exact OCR text and explain medical terms in plain English and natural Tamil without ever diagnosing or recommending medication changes.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              ocrText: {
                type: Type.STRING,
                description: 'Verbatim OCR text extracted from the uploaded report.',
              },
              summaryEn: {
                type: Type.STRING,
                description: '2-3 sentence plain English summary without diagnosis or medicine advice.',
              },
              summaryTa: {
                type: Type.STRING,
                description: '2-3 sentence plain Tamil summary without diagnosis or medicine advice.',
              },
              terms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    observedValue: { type: Type.STRING },
                    referenceNote: { type: Type.STRING },
                    simpleEnglish: { type: Type.STRING },
                    simpleTamil: { type: Type.STRING },
                    discussWithDoctor: { type: Type.BOOLEAN },
                  },
                },
              },
              doctorQuestionsEn: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              doctorQuestionsTa: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as {
        ocrText?: string;
        summaryEn?: string;
        summaryTa?: string;
        terms?: MedicalReport['terms'];
        doctorQuestionsEn?: string[];
        doctorQuestionsTa?: string[];
      };

      const newReport: MedicalReport = {
        id: createId('rep'),
        fileName: String(fileName).slice(0, 140),
        mimeType: resolvedMime,
        uploadedAt: new Date().toISOString().slice(0, 10),
        ocrText: parsed.ocrText || textContent || 'No text extracted from document.',
        summaryEn:
          parsed.summaryEn ||
          'Report processed. Please review the extracted values with your doctor.',
        summaryTa:
          parsed.summaryTa ||
          'அறிக்கை படிக்கப்பட்டது. இதில் உள்ள விவரங்களை உங்கள் மருத்துவருடன் கலந்துரையாடவும்.',
        terms: Array.isArray(parsed.terms) ? parsed.terms : [],
        doctorQuestionsEn: Array.isArray(parsed.doctorQuestionsEn)
          ? parsed.doctorQuestionsEn
          : [],
        doctorQuestionsTa: Array.isArray(parsed.doctorQuestionsTa)
          ? parsed.doctorQuestionsTa
          : [],
        disclaimerEn:
          'Educational summary only. This AI explanation does not diagnose conditions or recommend changing medicines. Discuss all values with your doctor.',
        disclaimerTa:
          'கல்வி மற்றும் புரிதலுக்காக மட்டுமே. இது நோயை உறுதிப்படுத்தாது மற்றும் மருந்துகளை மாற்றப் பரிந்துரைக்காது. அனைத்து அளவுகளையும் உங்கள் மருத்துவரிடம் ஆலோசிக்கவும்.',
        analyzedByModel: 'gemini-4-hydrogen',
        isSample: false,
      };

      state.reports.unshift(newReport);

      const highlightedCount = newReport.terms.filter((t) => t.discussWithDoctor).length;
      state.notifications.unshift({
        id: createId('notif'),
        agentId: 'medical_report',
        titleEn: `Report Analyzed: ${newReport.fileName}`,
        titleTa: `மருத்துவ அறிக்கை ஆய்வு முடிந்தது: ${newReport.fileName}`,
        messageEn: `Extracted OCR text and identified ${highlightedCount} value(s) to discuss with your doctor.`,
        messageTa: `அறிக்கை எழுத்துக்கள் படிக்கப்பட்டு மருத்துவருடன் பேச ${highlightedCount} முக்கிய அம்சங்கள் குறிக்கப்பட்டன.`,
        severity: highlightedCount > 0 ? 'warning' : 'info',
        createdAt: new Date().toISOString(),
        read: false,
        requiresApproval: false,
        approvalStatus: 'none',
      });

      saveState(state);
      res.json({ state, report: newReport });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to analyze medical report with Gemini.';
      res.status(502).json({ error: message });
    }
  });

  // Coordinated 4-Agent AI Workflow
  app.post('/api/agents/run-workflow', async (_req, res) => {
    const state = loadState();
    if (!state.consent.granted) {
      res.status(403).json({
        error:
          'Patient consent is required before the 4 AI agents can monitor and analyze patient records.',
      });
      return;
    }

    try {
      const ai = getGeminiClient();

      const snapshot = {
        today: new Date().toISOString().slice(0, 10),
        patient: {
          name: state.patient.nameEn,
          age: state.patient.age,
          conditions: state.patient.conditionsEn,
        },
        pendingReminders: state.reminders
          .filter((r) => !r.completed)
          .map((r) => ({ id: r.id, category: r.category, title: r.titleEn, date: r.date, time: r.time })),
        completedCount: state.reminders.filter((r) => r.completed).length,
        appointments: state.appointments.map((a) => ({
          id: a.id,
          doctor: a.doctorName,
          date: a.date,
          time: a.time,
          estimatedWaitMinutes: a.estimatedWaitMinutes,
          status: a.status,
          reminderSent: a.reminderSent,
        })),
        availableSlots: state.slots
          .filter((s) => s.available)
          .map((s) => ({
            id: s.id,
            doctor: s.doctorName,
            department: s.department,
            date: s.date,
            time: s.time,
            patientsInQueue: s.patientsInQueue,
          })),
        vaccinations: state.vaccinations.map((v) => ({
          id: v.id,
          name: v.vaccineNameEn,
          dueDate: v.dueDate,
          status: v.status,
          reminderSent: v.reminderSent,
        })),
        recentReports: state.reports.slice(0, 2).map((r) => ({
          fileName: r.fileName,
          uploadedAt: r.uploadedAt,
          highlightedTerms: r.terms
            .filter((t) => t.discussWithDoctor)
            .map((t) => `${t.term}: ${t.observedValue}`),
        })),
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this elderly patient's current care snapshot and coordinate our 4 specialized agents (elderly_care, hospital_mgmt, medical_report, vaccination) through the 6-stage workflow:
1. monitor
2. identify
3. analyze
4. plan
5. notify
6. approval (propose 1-2 important actions requiring explicit user or family caregiver approval before executing—never prescribe or alter medication!)

Patient Care Snapshot:
${JSON.stringify(snapshot, null, 2)}`,
        config: {
          systemInstruction:
            'You coordinate 4 healthcare assistant agents for an elderly patient in English and Tamil. Be practical, grounded strictly in the provided snapshot data, and never diagnose or recommend medication changes.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              agentFocus: {
                type: Type.OBJECT,
                properties: {
                  elderlyCareEn: { type: Type.STRING },
                  elderlyCareTa: { type: Type.STRING },
                  hospitalMgmtEn: { type: Type.STRING },
                  hospitalMgmtTa: { type: Type.STRING },
                  medicalReportEn: { type: Type.STRING },
                  medicalReportTa: { type: Type.STRING },
                  vaccinationEn: { type: Type.STRING },
                  vaccinationTa: { type: Type.STRING },
                },
              },
              communications: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    fromAgent: { type: Type.STRING },
                    toAgent: { type: Type.STRING },
                    messageEn: { type: Type.STRING },
                    messageTa: { type: Type.STRING },
                  },
                },
              },
              actionPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepNumber: { type: Type.INTEGER },
                    stage: { type: Type.STRING },
                    ownerAgent: { type: Type.STRING },
                    titleEn: { type: Type.STRING },
                    titleTa: { type: Type.STRING },
                    detailEn: { type: Type.STRING },
                    detailTa: { type: Type.STRING },
                  },
                },
              },
              approvalProposals: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    agentId: { type: Type.STRING },
                    titleEn: { type: Type.STRING },
                    titleTa: { type: Type.STRING },
                    messageEn: { type: Type.STRING },
                    messageTa: { type: Type.STRING },
                    actionType: { type: Type.STRING },
                    actionSummaryEn: { type: Type.STRING },
                    actionSummaryTa: { type: Type.STRING },
                    reminderTitleEn: { type: Type.STRING },
                    reminderTitleTa: { type: Type.STRING },
                    reminderTime: { type: Type.STRING },
                    targetId: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        agentFocus?: {
          elderlyCareEn?: string;
          elderlyCareTa?: string;
          hospitalMgmtEn?: string;
          hospitalMgmtTa?: string;
          medicalReportEn?: string;
          medicalReportTa?: string;
          vaccinationEn?: string;
          vaccinationTa?: string;
        };
        communications?: Array<{
          fromAgent?: string;
          toAgent?: string;
          messageEn?: string;
          messageTa?: string;
        }>;
        actionPlan?: Array<{
          stepNumber?: number;
          stage?: string;
          ownerAgent?: string;
          titleEn?: string;
          titleTa?: string;
          detailEn?: string;
          detailTa?: string;
        }>;
        approvalProposals?: Array<{
          agentId?: string;
          titleEn?: string;
          titleTa?: string;
          messageEn?: string;
          messageTa?: string;
          actionType?: string;
          actionSummaryEn?: string;
          actionSummaryTa?: string;
          reminderTitleEn?: string;
          reminderTitleTa?: string;
          reminderTime?: string;
          targetId?: string;
        }>;
      };

      const validAgent = (id?: string) =>
        id === 'elderly_care' ||
        id === 'hospital_mgmt' ||
        id === 'medical_report' ||
        id === 'vaccination'
          ? id
          : 'elderly_care';

      const validStage = (s?: string) =>
        s === 'monitor' ||
        s === 'identify' ||
        s === 'analyze' ||
        s === 'plan' ||
        s === 'notify' ||
        s === 'approval'
          ? s
          : 'plan';

      const workflowRun: AgentWorkflowRun = {
        id: createId('wf'),
        ranAt: new Date().toISOString(),
        model: 'gemini-4-hydrogen',
        isSample: false,
        agentStatuses: {
          elderly_care: {
            state: 'ready',
            lastFocusEn: parsed.agentFocus?.elderlyCareEn || 'Monitoring daily medicine, food, and water schedule.',
            lastFocusTa: parsed.agentFocus?.elderlyCareTa || 'தினசரி மருந்து, உணவு மற்றும் குடிநீர் அட்டவணையை கண்காணிக்கிறது.',
          },
          hospital_mgmt: {
            state: 'ready',
            lastFocusEn: parsed.agentFocus?.hospitalMgmtEn || 'Reviewing upcoming appointments and clinic wait estimates.',
            lastFocusTa: parsed.agentFocus?.hospitalMgmtTa || 'வரவிருக்கும் மருத்துவ சந்திப்புகள் மற்றும் காத்திருப்பு நேரத்தை ஆராய்கிறது.',
          },
          medical_report: {
            state: 'ready',
            lastFocusEn: parsed.agentFocus?.medicalReportEn || 'Highlighting lab terms for doctor discussion.',
            lastFocusTa: parsed.agentFocus?.medicalReportTa || 'மருத்துவருடன் விவாதிக்க வேண்டிய பரிசோதனை அளவுகளை குறிக்கிறது.',
          },
          vaccination: {
            state: 'awaiting_approval',
            lastFocusEn: parsed.agentFocus?.vaccinationEn || 'Tracking upcoming vaccine due dates and advance reminders.',
            lastFocusTa: parsed.agentFocus?.vaccinationTa || 'வரவிருக்கும் தடுப்பூசி தேதிகளையும் முன் நினைவூட்டல்களையும் கண்காணிக்கிறது.',
          },
        },
        communications: (parsed.communications || []).slice(0, 6).map((c) => ({
          fromAgent: validAgent(c.fromAgent),
          toAgent: validAgent(c.toAgent),
          messageEn: c.messageEn || '',
          messageTa: c.messageTa || '',
        })),
        actionPlan: (parsed.actionPlan || []).slice(0, 6).map((p, idx) => ({
          stepNumber: p.stepNumber || idx + 1,
          stage: validStage(p.stage),
          ownerAgent: validAgent(p.ownerAgent),
          titleEn: p.titleEn || `Step ${idx + 1}`,
          titleTa: p.titleTa || `படி ${idx + 1}`,
          detailEn: p.detailEn || '',
          detailTa: p.detailTa || '',
        })),
      };

      state.lastWorkflowRun = workflowRun;

      const proposals = (parsed.approvalProposals || []).slice(0, 2);
      for (const prop of proposals) {
        const actionType =
          prop.actionType === 'add_reminder' ||
          prop.actionType === 'send_vaccine_reminder' ||
          prop.actionType === 'send_appointment_reminder' ||
          prop.actionType === 'notify_caregiver'
            ? prop.actionType
            : 'notify_caregiver';

        const notif: SmartNotification = {
          id: createId('notif'),
          agentId: validAgent(prop.agentId),
          titleEn: prop.titleEn || 'Agent Approval Request',
          titleTa: prop.titleTa || 'முகவர் அனுமதி கோரிக்கை',
          messageEn: prop.messageEn || 'Please review and approve this coordinated care action.',
          messageTa: prop.messageTa || 'இந்த ஒருங்கிணைந்த பராமரிப்பு நடவடிக்கையை சரிபார்த்து அனுமதிக்கவும்.',
          severity: 'warning',
          createdAt: new Date().toISOString(),
          read: false,
          requiresApproval: true,
          approvalStatus: 'pending',
          actionPayload: {
            type: actionType,
            summaryEn: prop.actionSummaryEn || prop.titleEn || 'Execute coordinated action',
            summaryTa: prop.actionSummaryTa || prop.titleTa || 'ஒருங்கிணைந்த நடவடிக்கையை செயல்படுத்தவும்',
            category: 'water',
            titleEn: prop.reminderTitleEn || 'Evening Hydration Check',
            titleTa: prop.reminderTitleTa || 'மாலை குடிநீர் நினைவூட்டல்',
            time: prop.reminderTime || '18:00',
            date: new Date().toISOString().slice(0, 10),
            targetId: prop.targetId,
          },
        };
        state.notifications.unshift(notif);
      }

      saveState(state);
      res.json(state);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to run coordinated agent workflow.';
      res.status(502).json({ error: message });
    }
  });

  // Approve or decline agent action notification
  app.post('/api/notifications/:id/respond', (req, res) => {
    const { id } = req.params;
    const { decision, responderName } = req.body as {
      decision?: 'approved' | 'declined';
      responderName?: string;
    };

    if (decision !== 'approved' && decision !== 'declined') {
      res.status(400).json({ error: 'Decision must be approved or declined.' });
      return;
    }

    const state = loadState();
    const notif = state.notifications.find((n) => n.id === id);
    if (!notif) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }

    notif.approvalStatus = decision;
    notif.read = true;
    notif.approvedBy = responderName || state.patient.caregiverName;
    notif.approvedAt = new Date().toISOString();

    if (decision === 'approved' && notif.actionPayload) {
      const payload = notif.actionPayload;
      if (payload.type === 'send_vaccine_reminder') {
        const vac =
          state.vaccinations.find((v) => v.id === payload.targetId) ||
          state.vaccinations.find((v) => v.status !== 'completed');
        if (vac) vac.reminderSent = true;
      } else if (payload.type === 'send_appointment_reminder') {
        const appt =
          state.appointments.find((a) => a.id === payload.targetId) ||
          state.appointments.find((a) => a.status === 'scheduled');
        if (appt) appt.reminderSent = true;
      } else if (payload.type === 'add_reminder') {
        state.reminders.push({
          id: createId('rem'),
          category: payload.category || 'water',
          titleEn: payload.titleEn || payload.summaryEn,
          titleTa: payload.titleTa || payload.summaryTa,
          instructionsEn: 'Added via approved Elderly Care Agent coordination.',
          instructionsTa: 'அனுமதிக்கப்பட்ட முதியோர் பராமரிப்பு முகவர் வழியாக சேர்க்கப்பட்டது.',
          date: payload.date || new Date().toISOString().slice(0, 10),
          time: payload.time || '18:00',
          completed: false,
          completedAt: null,
          voiceNotified: false,
          source: 'agent',
        });
      } else if (payload.type === 'notify_caregiver') {
        state.caregiverNotes.unshift({
          id: createId('note'),
          author: `Caregiver Confirmed (${notif.approvedBy})`,
          createdAt: new Date().toISOString(),
          noteEn: `Approved agent action: ${payload.summaryEn}`,
          noteTa: `அனுமதிக்கப்பட்ட முகவர் நடவடிக்கை: ${payload.summaryTa}`,
          flaggedForDoctor: false,
        });
      }
    }

    saveState(state);
    res.json(state);
  });

  app.post('/api/notifications/mark-all-read', (_req, res) => {
    const state = loadState();
    for (const n of state.notifications) {
      n.read = true;
    }
    saveState(state);
    res.json(state);
  });

  // Caregiver note
  app.post('/api/caregiver/notes', (req, res) => {
    const { author, noteEn, noteTa, flaggedForDoctor } = req.body as Partial<CaregiverNote>;
    if (!noteEn && !noteTa) {
      res.status(400).json({ error: 'Note text is required.' });
      return;
    }
    const state = loadState();
    const entry: CaregiverNote = {
      id: createId('note'),
      author: String(author || state.patient.caregiverName).trim().slice(0, 80),
      createdAt: new Date().toISOString(),
      noteEn: String(noteEn || noteTa || '').trim().slice(0, 400),
      noteTa: String(noteTa || noteEn || '').trim().slice(0, 400),
      flaggedForDoctor: Boolean(flaggedForDoctor),
    };
    state.caregiverNotes.unshift(entry);
    saveState(state);
    res.json(state);
  });

  // Natural Tamil & English Voice Synthesis via Gemini TTS
  app.post('/api/tts', async (req, res) => {
    const { text, lang } = req.body as { text?: string; lang?: 'en' | 'ta' };
    if (!text || !text.trim()) {
      res.status(400).json({ error: 'Text is required for speech output.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const stylePrompt =
        lang === 'ta'
          ? 'Warm, gentle, slow, and clearly pronounced Tamil healthcare voice for an elderly listener.'
          : 'Warm, calm, clear, and reassuring healthcare voice for an elderly listener.';

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: text.trim().slice(0, 800),
                speechMetadata: {
                  style: stylePrompt,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'No audio returned from speech model.' });
        return;
      }
      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'TTS generation failed.';
      res.status(502).json({ error: message });
    }
  });

  // Reset demo data
  app.post('/api/reset-demo', (_req, res) => {
    const seed = createInitialSeedState();
    saveState(seed);
    res.json(seed);
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HealthCare AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
