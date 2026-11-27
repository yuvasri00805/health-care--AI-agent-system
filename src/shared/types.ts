export type Language = 'en' | 'ta';

export type ReminderCategory = 'medicine' | 'food' | 'water';

export type AgentId =
  | 'elderly_care'
  | 'hospital_mgmt'
  | 'medical_report'
  | 'vaccination';

export interface PatientProfile {
  id: string;
  nameEn: string;
  nameTa: string;
  age: number;
  bloodGroup: string;
  conditionsEn: string[];
  conditionsTa: string[];
  allergiesEn: string[];
  allergiesTa: string[];
  primaryHospital: string;
  primaryDoctor: string;
  caregiverName: string;
  caregiverRelationEn: string;
  caregiverRelationTa: string;
  caregiverPhone: string;
  emergencyHospitalPhone: string;
  emergencyAmbulance: string;
}

export interface PatientConsent {
  granted: boolean;
  grantedBy: string;
  updatedAt: string | null;
  scopes: {
    elderlyCare: boolean;
    hospitalManagement: boolean;
    medicalReports: boolean;
    vaccinations: boolean;
  };
}

export interface CareReminder {
  id: string;
  category: ReminderCategory;
  titleEn: string;
  titleTa: string;
  instructionsEn: string;
  instructionsTa: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  completed: boolean;
  completedAt: string | null;
  voiceNotified: boolean;
  source: 'sample' | 'user' | 'agent';
}

export interface HospitalSlot {
  id: string;
  hospital: string;
  department: string;
  doctorName: string;
  date: string;
  time: string;
  patientsInQueue: number;
  avgConsultMinutes: number;
  historicalLoadFactor: number; // 0.85 to 1.4 sample data multiplier
  available: boolean;
}

export interface Appointment {
  id: string;
  hospital: string;
  department: string;
  doctorName: string;
  date: string;
  time: string;
  estimatedWaitMinutes: number;
  waitBasisNote: string;
  status: 'scheduled' | 'rescheduled' | 'completed' | 'cancelled';
  reminderSent: boolean;
  notes: string;
  slotId?: string;
}

export interface ReportTermExplanation {
  term: string;
  observedValue: string;
  referenceNote: string;
  simpleEnglish: string;
  simpleTamil: string;
  discussWithDoctor: boolean;
}

export interface MedicalReport {
  id: string;
  fileName: string;
  mimeType: string;
  uploadedAt: string;
  ocrText: string;
  summaryEn: string;
  summaryTa: string;
  terms: ReportTermExplanation[];
  doctorQuestionsEn: string[];
  doctorQuestionsTa: string[];
  disclaimerEn: string;
  disclaimerTa: string;
  analyzedByModel: string;
  isSample: boolean;
}

export interface VaccinationRecord {
  id: string;
  vaccineNameEn: string;
  vaccineNameTa: string;
  doseLabel: string;
  dueDate: string;
  administeredDate: string | null;
  status: 'completed' | 'upcoming' | 'pending';
  clinic: string;
  reminderSent: boolean;
  notesEn: string;
  notesTa: string;
}

export type ProposedActionType =
  | 'add_reminder'
  | 'send_vaccine_reminder'
  | 'send_appointment_reminder'
  | 'reschedule_recommended_slot'
  | 'notify_caregiver';

export interface ProposedActionPayload {
  type: ProposedActionType;
  summaryEn: string;
  summaryTa: string;
  category?: ReminderCategory;
  titleEn?: string;
  titleTa?: string;
  time?: string;
  date?: string;
  targetId?: string;
}

export interface SmartNotification {
  id: string;
  agentId: AgentId;
  titleEn: string;
  titleTa: string;
  messageEn: string;
  messageTa: string;
  severity: 'info' | 'warning' | 'urgent';
  createdAt: string;
  read: boolean;
  requiresApproval: boolean;
  approvalStatus: 'none' | 'pending' | 'approved' | 'declined';
  approvedBy?: string;
  approvedAt?: string;
  actionPayload?: ProposedActionPayload;
}

export interface AgentCommunicationMessage {
  fromAgent: AgentId;
  toAgent: AgentId;
  messageEn: string;
  messageTa: string;
}

export interface AgentActionPlanStep {
  stepNumber: number;
  stage:
    | 'monitor'
    | 'identify'
    | 'analyze'
    | 'plan'
    | 'notify'
    | 'approval';
  ownerAgent: AgentId;
  titleEn: string;
  titleTa: string;
  detailEn: string;
  detailTa: string;
}

export interface AgentWorkflowRun {
  id: string;
  ranAt: string;
  model: string;
  isSample: boolean;
  agentStatuses: Record<
    AgentId,
    {
      state: 'monitoring' | 'coordinating' | 'awaiting_approval' | 'ready';
      lastFocusEn: string;
      lastFocusTa: string;
    }
  >;
  communications: AgentCommunicationMessage[];
  actionPlan: AgentActionPlanStep[];
}

export interface CaregiverNote {
  id: string;
  author: string;
  createdAt: string;
  noteEn: string;
  noteTa: string;
  flaggedForDoctor: boolean;
}

export interface HealthcareAppState {
  patient: PatientProfile;
  consent: PatientConsent;
  reminders: CareReminder[];
  slots: HospitalSlot[];
  appointments: Appointment[];
  reports: MedicalReport[];
  vaccinations: VaccinationRecord[];
  notifications: SmartNotification[];
  lastWorkflowRun: AgentWorkflowRun | null;
  caregiverNotes: CaregiverNote[];
}
