import { startLocalSpeech, type LocalSpeechSession } from './local-speech';

export async function startDesktopSpeech(stream: MediaStream): Promise<LocalSpeechSession> {
  // Electron does not ship Google's Web Speech API keys, so trying webkitSpeechRecognition
  // fails with a network error and wastes startup time. Capture directly to Moonshine locally.
  return startLocalSpeech(stream);
}
