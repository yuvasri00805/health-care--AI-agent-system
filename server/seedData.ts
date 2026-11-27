import type { HealthcareAppState } from '../src/shared/types.ts';

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getOffsetDateString(daysOffset: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysOffset);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialSeedState(): HealthcareAppState {
  const today = getTodayDateString();
  const in3Days = getOffsetDateString(3);
  const in5Days = getOffsetDateString(5);
  const in12Days = getOffsetDateString(12);
  const in45Days = getOffsetDateString(45);
  const prev30Days = getOffsetDateString(-30);

  return {
    patient: {
      id: 'PAT-2026-072',
      nameEn: 'Meenakshi Sundaram',
      nameTa: 'மீனாட்சி சுந்தரம்',
      age: 72,
      bloodGroup: 'O+',
      conditionsEn: ['Mild Hypertension', 'Type 2 Diabetes (Diet & Oral Meds)'],
      conditionsTa: ['மிதமான உயர் இரத்த அழுத்தம்', 'வகை 2 நீரிழிவு (உணவு மற்றும் மாத்திரை கட்டுப்பாடு)'],
      allergiesEn: ['Penicillin'],
      allergiesTa: ['பெனிசிலின்'],
      primaryHospital: 'Apollo Senior Care Clinic, Chennai',
      primaryDoctor: 'Dr. Kavitha Ramanathan (Geriatric Medicine)',
      caregiverName: 'Karthik Sundaram',
      caregiverRelationEn: 'Son & Primary Family Caregiver',
      caregiverRelationTa: 'மகன் மற்றும் முதன்மை குடும்ப பராமரிப்பாளர்',
      caregiverPhone: '+91 98400 12345',
      emergencyHospitalPhone: '+91 44 2829 3333',
      emergencyAmbulance: '108',
    },
    consent: {
      granted: false,
      grantedBy: 'Meenakshi Sundaram / Karthik Sundaram',
      updatedAt: null,
      scopes: {
        elderlyCare: true,
        hospitalManagement: true,
        medicalReports: true,
        vaccinations: true,
      },
    },
    reminders: [
      {
        id: 'rem-1',
        category: 'medicine',
        titleEn: 'Amlodipine 5mg (Blood Pressure)',
        titleTa: 'அம்லோடிபைன் 5mg (இரத்த அழுத்த மாத்திரை)',
        instructionsEn: 'Take 1 tablet after breakfast with warm water.',
        instructionsTa: 'காலை உணவிற்குப் பிறகு 1 மாத்திரையை வெதுவெதுப்பான நீருடன் எடுத்துக்கொள்ளவும்.',
        date: today,
        time: '08:30',
        completed: true,
        completedAt: new Date().toISOString(),
        voiceNotified: true,
        source: 'sample',
      },
      {
        id: 'rem-2',
        category: 'food',
        titleEn: 'Low-GI Breakfast (Idli & Sambar)',
        titleTa: 'குறைந்த சர்க்கரை காலை உணவு (இட்லி மற்றும் சாம்பார்)',
        instructionsEn: 'Eat 2 steamed idlis with vegetable sambar before morning tablets.',
        instructionsTa: 'காலை மாத்திரைகளுக்கு முன் 2 இட்லி மற்றும் காய்கறி சாம்பார் சாப்பிடவும்.',
        date: today,
        time: '08:00',
        completed: true,
        completedAt: new Date().toISOString(),
        voiceNotified: true,
        source: 'sample',
      },
      {
        id: 'rem-3',
        category: 'water',
        titleEn: 'Mid-Morning Hydration (250 ml Water)',
        titleTa: 'முற்பகல் குடிநீர் (250 மிலி தண்ணீர்)',
        instructionsEn: 'Drink 1 full glass of clean drinking water slowly.',
        instructionsTa: '1 முழு டம்ளர் சுத்தமான குடிநீரை மெதுவாக குடிக்கவும்.',
        date: today,
        time: '11:00',
        completed: false,
        completedAt: null,
        voiceNotified: false,
        source: 'sample',
      },
      {
        id: 'rem-4',
        category: 'medicine',
        titleEn: 'Metformin 500mg SR (Blood Sugar)',
        titleTa: 'மெட்ஃபார்மின் 500mg SR (சர்க்கரை கட்டுப்பாடு)',
        instructionsEn: 'Take 1 tablet immediately after lunch.',
        instructionsTa: 'மதிய உணவிற்கு உடனே 1 மாத்திரை எடுத்துக்கொள்ளவும்.',
        date: today,
        time: '13:30',
        completed: false,
        completedAt: null,
        voiceNotified: false,
        source: 'sample',
      },
      {
        id: 'rem-5',
        category: 'water',
        titleEn: 'Afternoon Hydration & Light Fruit',
        titleTa: 'மதியம் தண்ணீர் மற்றும் பழம்',
        instructionsEn: 'Drink 250 ml water and have half an apple or guava.',
        instructionsTa: '250 மிலி தண்ணீர் குடித்து அரை ஆப்பிள் அல்லது கொய்யா சாப்பிடவும்.',
        date: today,
        time: '16:30',
        completed: false,
        completedAt: null,
        voiceNotified: false,
        source: 'sample',
      },
      {
        id: 'rem-6',
        category: 'medicine',
        titleEn: 'Atorvastatin 10mg (Cholesterol)',
        titleTa: 'அடோர்வாஸ்டாடின் 10mg (கொழுப்பு கட்டுப்பாடு)',
        instructionsEn: 'Take 1 tablet after dinner before bedtime.',
        instructionsTa: 'இரவு உணவிற்குப் பிறகு தூங்கும் முன் 1 மாத்திரை எடுத்துக்கொள்ளவும்.',
        date: today,
        time: '21:00',
        completed: false,
        completedAt: null,
        voiceNotified: false,
        source: 'sample',
      },
    ],
    slots: [
      {
        id: 'slot-101',
        hospital: 'Apollo Senior Care Clinic, Chennai',
        department: 'Geriatric Medicine',
        doctorName: 'Dr. Kavitha Ramanathan',
        date: in3Days,
        time: '09:30',
        patientsInQueue: 2,
        avgConsultMinutes: 10,
        historicalLoadFactor: 0.9,
        available: false,
      },
      {
        id: 'slot-102',
        hospital: 'Apollo Senior Care Clinic, Chennai',
        department: 'Geriatric Medicine',
        doctorName: 'Dr. Kavitha Ramanathan',
        date: in3Days,
        time: '11:15',
        patientsInQueue: 5,
        avgConsultMinutes: 10,
        historicalLoadFactor: 1.25,
        available: true,
      },
      {
        id: 'slot-103',
        hospital: 'Apollo Senior Care Clinic, Chennai',
        department: 'Cardiology & BP Check',
        doctorName: 'Dr. S. Venkataraman',
        date: in5Days,
        time: '09:00',
        patientsInQueue: 1,
        avgConsultMinutes: 12,
        historicalLoadFactor: 0.85,
        available: true,
      },
      {
        id: 'slot-104',
        hospital: 'Apollo Senior Care Clinic, Chennai',
        department: 'Endocrinology (Diabetes)',
        doctorName: 'Dr. Priya Natarajan',
        date: in5Days,
        time: '14:30',
        patientsInQueue: 4,
        avgConsultMinutes: 11,
        historicalLoadFactor: 1.15,
        available: true,
      },
      {
        id: 'slot-105',
        hospital: 'MIOT Elder Wellness Center',
        department: 'Immunization & Preventive Care',
        doctorName: 'Dr. R. Subramanian',
        date: in12Days,
        time: '10:00',
        patientsInQueue: 2,
        avgConsultMinutes: 8,
        historicalLoadFactor: 0.95,
        available: true,
      },
    ],
    appointments: [
      {
        id: 'appt-1',
        hospital: 'Apollo Senior Care Clinic, Chennai',
        department: 'Geriatric Medicine',
        doctorName: 'Dr. Kavitha Ramanathan',
        date: in3Days,
        time: '09:30',
        estimatedWaitMinutes: 18,
        waitBasisNote: 'Sample queue model: 2 patients ahead × 10 min avg × 0.90 morning load factor',
        status: 'scheduled',
        reminderSent: true,
        notes: 'Quarterly blood pressure, HbA1c, and lab report discussion.',
        slotId: 'slot-101',
      },
    ],
    reports: [
      {
        id: 'rep-sample-1',
        fileName: 'Sample_Quarterly_Blood_Panel.pdf',
        mimeType: 'application/pdf',
        uploadedAt: prev30Days,
        ocrText:
          'PATIENT: MEENAKSHI SUNDARAM (72Y/F)\nFASTING BLOOD GLUCOSE: 134 mg/dL (Ref: 70-99 mg/dL)\nHbA1c: 6.9% (Ref: <5.7% normal; <7.0% target for many older adults)\nSERUM CREATININE: 0.9 mg/dL (Ref: 0.6-1.1 mg/dL)\nHEMOGLOBIN: 11.4 g/dL (Ref: 12.0-15.5 g/dL)\nTOTAL CHOLESTEROL: 178 mg/dL (Ref: <200 mg/dL)',
        summaryEn:
          'Sample demonstration report showing routine diabetes, kidney, and blood count values. Fasting sugar and hemoglobin are slightly outside standard adult reference ranges and are helpful points to review calmly with Dr. Kavitha at the upcoming visit.',
        summaryTa:
          'இது மாதிரி இரத்த பரிசோதனை அறிக்கை ஆகும். உண்ணாவிரத சர்க்கரை அளவு மற்றும் ஹீமோகுளோபின் அளவுகளை அடுத்த மருத்துவ சந்திப்பில் டாக்டர் கவிதாவுடன் கலந்துரையாடலாம்.',
        terms: [
          {
            term: 'HbA1c (Glycated Hemoglobin)',
            observedValue: '6.9%',
            referenceNote: 'Standard non-diabetic <5.7%; individualized senior target often discussed with doctor',
            simpleEnglish:
              'Shows your average blood sugar level over the past 2 to 3 months.',
            simpleTamil:
              'கடந்த 2 முதல் 3 மாதங்களில் உங்கள் சராசரி இரத்த சர்க்கரை அளவைக் காட்டும் பரிசோதனை.',
            discussWithDoctor: true,
          },
          {
            term: 'Hemoglobin',
            observedValue: '11.4 g/dL',
            referenceNote: 'Typical adult female reference: 12.0–15.5 g/dL',
            simpleEnglish:
              'A protein in red blood cells that carries oxygen. This reading is mildly below the usual range.',
            simpleTamil:
              'இரத்த சிவப்பணுக்களில் ஆக்சிஜனை எடுத்துச் செல்லும் புரதம். இது சாதாரண அளவை விட சற்று குறைவாக உள்ளது.',
            discussWithDoctor: true,
          },
          {
            term: 'Serum Creatinine',
            observedValue: '0.9 mg/dL',
            referenceNote: 'Reference: 0.6–1.1 mg/dL',
            simpleEnglish:
              'A common marker used to check how well the kidneys are filtering waste. This number is within the listed range.',
            simpleTamil:
              'சிறுநீரகம் எவ்வளவு நன்றாக செயல்படுகிறது என்பதைக் காட்டும் அளவு. இது சாதாரண வரம்பிற்குள் உள்ளது.',
            discussWithDoctor: false,
          },
        ],
        doctorQuestionsEn: [
          'Is an HbA1c of 6.9% within my personalized target range for my age?',
          'Should we look into iron or nutrition support for my hemoglobin of 11.4 g/dL?',
        ],
        doctorQuestionsTa: [
          'என் வயதுக்கு 6.9% HbA1c அளவு சரியான இலக்கிற்குள் உள்ளதா?',
          '11.4 g/dL ஹீமோகுளோபின் அளவிற்கு உணவு அல்லது சத்து குறித்து ஆலோசனை தேவையா?',
        ],
        disclaimerEn:
          'Educational summary only. Does not diagnose conditions or recommend changing prescribed medicines. Always consult your physician.',
        disclaimerTa:
          'இது தகவல் விளக்கத்திற்காக மட்டுமே. நோயை உறுதிப்படுத்தவோ மருந்துகளை மாற்றவோ பயன்படுத்தக்கூடாது. எப்போதும் உங்கள் மருத்துவரை அணுகவும்.',
        analyzedByModel: 'Sample Demonstration Record',
        isSample: true,
      },
    ],
    vaccinations: [
      {
        id: 'vac-1',
        vaccineNameEn: 'Annual Influenza (Flu Shot)',
        vaccineNameTa: 'வருடாந்திர காய்ச்சல் தடுப்பூசி (Influenza)',
        doseLabel: '2026 Seasonal Dose',
        dueDate: in12Days,
        administeredDate: null,
        status: 'upcoming',
        clinic: 'MIOT Elder Wellness Center',
        reminderSent: false,
        notesEn: 'Recommended yearly seasonal protection for adults over 65.',
        notesTa: '65 வயதுக்கு மேற்பட்டவர்களுக்கு ஆண்டுதோறும் பரிந்துரைக்கப்படும் தடுப்பூசி.',
      },
      {
        id: 'vac-2',
        vaccineNameEn: 'Pneumococcal Conjugate (PCV20)',
        vaccineNameTa: 'நிமோனியா தடுப்பூசி (PCV20)',
        doseLabel: 'Single Adult Dose',
        dueDate: prev30Days,
        administeredDate: prev30Days,
        status: 'completed',
        clinic: 'Apollo Senior Care Clinic, Chennai',
        reminderSent: true,
        notesEn: 'Completed without side effects.',
        notesTa: 'பக்க விளைவுகள் இன்றி வெற்றிகரமாக போடப்பட்டது.',
      },
      {
        id: 'vac-3',
        vaccineNameEn: 'Herpes Zoster (Shingles) Dose 2',
        vaccineNameTa: 'அக்கி தடுப்பூசி (Shingles) இரண்டாவது டோஸ்',
        doseLabel: 'Dose 2 of 2',
        dueDate: in45Days,
        administeredDate: null,
        status: 'pending',
        clinic: 'Apollo Senior Care Clinic, Chennai',
        reminderSent: false,
        notesEn: 'Follow-up booster 2 months after initial dose.',
        notesTa: 'முதல் டோஸுக்கு 2 மாதங்களுக்குப் பிறகு போட வேண்டிய பூஸ்டர் தடுப்பூசி.',
      },
    ],
    notifications: [
      {
        id: 'notif-sample-1',
        agentId: 'elderly_care',
        titleEn: 'Mid-Morning Water Reminder Ready',
        titleTa: 'முற்பகல் குடிநீர் நினைவூட்டல் தயார்',
        messageEn: '11:00 AM hydration reminder is scheduled with Tamil & English voice playback.',
        messageTa: 'காலை 11:00 மணி குடிநீர் நினைவூட்டல் தமிழ் மற்றும் ஆங்கில குரல் அறிவிப்புடன் தயாராக உள்ளது.',
        severity: 'info',
        createdAt: new Date().toISOString(),
        read: false,
        requiresApproval: false,
        approvalStatus: 'none',
      },
      {
        id: 'notif-sample-2',
        agentId: 'vaccination',
        titleEn: 'Advance Approval: Annual Flu Vaccine Reminder',
        titleTa: 'முன் அனுமதி: வருடாந்திர காய்ச்சல் தடுப்பூசி நினைவூட்டல்',
        messageEn: `Vaccination Agent recommends sending an advance clinic reminder for Annual Influenza due on ${in12Days}. Approve to mark reminder scheduled.`,
        messageTa: `${in12Days} அன்று போட வேண்டிய வருடாந்திர காய்ச்சல் தடுப்பூசிக்கான முன் நினைவூட்டலை அனுப்ப அனுமதி கோரப்படுகிறது.`,
        severity: 'warning',
        createdAt: new Date().toISOString(),
        read: false,
        requiresApproval: true,
        approvalStatus: 'pending',
        actionPayload: {
          type: 'send_vaccine_reminder',
          summaryEn: 'Schedule advance reminder for Annual Influenza (Flu Shot)',
          summaryTa: 'வருடாந்திர காய்ச்சல் தடுப்பூசிக்கு முன் நினைவூட்டல் அமைக்கவும்',
          targetId: 'vac-1',
        },
      },
    ],
    lastWorkflowRun: null,
    caregiverNotes: [
      {
        id: 'note-1',
        author: 'Karthik Sundaram (Son)',
        createdAt: new Date().toISOString(),
        noteEn: 'Amma took her morning BP tablet on time after breakfast. Energy looks good today.',
        noteTa: 'அம்மா காலை உணவுக்குப் பின் இரத்த அழுத்த மாத்திரையை சரியான நேரத்தில் எடுத்துக்கொண்டார்.',
        flaggedForDoctor: false,
      },
    ],
  };
}
