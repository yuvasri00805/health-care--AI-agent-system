import type { Language } from '../shared/types.ts';

let currentAudio: HTMLAudioElement | null = null;

export function stopAllVoice(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWithBrowserSynthesis(
  text: string,
  lang: Language,
  onEnd?: () => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return false;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();

  if (lang === 'ta') {
    const tamilVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('ta')) ||
      voices.find((v) => v.name.toLowerCase().includes('tamil'));
    if (tamilVoice) {
      utterance.voice = tamilVoice;
    }
    utterance.lang = 'ta-IN';
  } else {
    const enVoice =
      voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (enVoice) {
      utterance.voice = enVoice;
    }
    utterance.lang = 'en-IN';
  }

  utterance.rate = 0.92;
  utterance.pitch = 1.0;
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

export async function speakHealthcareMessage(
  text: string,
  lang: Language,
  options?: {
    onStart?: () => void;
    onEnd?: () => void;
    onEngineUsed?: (engine: 'gemini-tts' | 'browser-speech') => void;
  }
): Promise<void> {
  stopAllVoice();
  options?.onStart?.();

  try {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, lang }),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        audioBase64?: string;
        mimeType?: string;
      };
      if (data.audioBase64) {
        const audio = new Audio(
          `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
        );
        currentAudio = audio;
        options?.onEngineUsed?.('gemini-tts');
        audio.onended = () => {
          currentAudio = null;
          options?.onEnd?.();
        };
        audio.onerror = () => {
          currentAudio = null;
          speakWithBrowserSynthesis(text, lang, options?.onEnd);
        };
        await audio.play();
        return;
      }
    }
  } catch {
    // Fall back gracefully to browser speech synthesis
  }

  options?.onEngineUsed?.('browser-speech');
  speakWithBrowserSynthesis(text, lang, options?.onEnd);
}

export interface SpeechRecognitionHandle {
  stop: () => void;
}

export function startVoiceCommandListener(
  lang: Language,
  onTranscript: (transcript: string) => void,
  onError: (msg: string) => void,
  onEnd: () => void
): SpeechRecognitionHandle | null {
  const win = window as unknown as {
    SpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: ((e: { error: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    webkitSpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: ((e: { error: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
  };

  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) {
    onError(
      lang === 'ta'
        ? 'இந்த உலாவியில் மைக்ரோஃபோன் குரல் உணரி ஆதரவு இல்லை. கீழே உள்ள விரைவு பொத்தான்களைப் பயன்படுத்தவும்.'
        : 'Speech recognition is not supported in this browser. Please use the quick voice command buttons below.'
    );
    return null;
  }

  const recognition = new Ctor();
  recognition.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || '';
    if (transcript.trim()) {
      onTranscript(transcript.trim());
    }
  };

  recognition.onerror = (event) => {
    onError(
      lang === 'ta'
        ? `குரல் உள்ளீட்டு பிழை: ${event.error}`
        : `Microphone error: ${event.error}`
    );
  };

  recognition.onend = () => {
    onEnd();
  };

  recognition.start();
  return {
    stop: () => recognition.stop(),
  };
}
