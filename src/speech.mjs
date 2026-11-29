export function speechErrorMessage(code) {
  const messages = {
    network: 'The browser could not connect to its speech service (network). Microphone permission alone cannot fix this. Open http://localhost:3000 in Google Chrome and try there. Gemini is a separate service.',
    'not-allowed': 'Microphone access was blocked. Allow microphone access in your browser and Windows settings, then try again.',
    'service-not-allowed': 'This browser cannot use its speech service. Open http://localhost:3000 in Google Chrome and try there.',
    'audio-capture': 'The browser could not use your microphone. Check that a microphone is connected and selected.',
    'no-speech': 'No speech was detected. Check your microphone input and try again.',
    'language-not-supported': 'This browser does not support the selected speech language (en-IN). Try Google Chrome.',
    aborted: 'Dictation was cancelled.'
  };
  return messages[code] || `Speech recognition stopped (${code || 'unknown error'}). Your formula has not changed. You can type below.`;
}

// One active session, no automatic retries after permission/network failures.
export function createSpeechSession({Recognition, onState, onMessage, onTranscript, onComplete, onUnavailable, continuous = true}) {
  const recognition = new Recognition();
  recognition.lang = 'en-IN';
  recognition.interimResults = true;
  recognition.continuous = continuous;
  let failed = false;
  let ended = false;
  let stopping = false;
  let finalText = '';
  let receivedResult = false;
  recognition.onstart = () => {
    if (ended || failed) return;
    if (stopping) { recognition.stop(); return; }
    onState('listening');
    onMessage(continuous ? 'Listening — speak your whole request, then click Stop to send it.' : 'Listening — speak your phrase. A pause finishes dictation, or tap Stop.');
  };
  recognition.onresult = event => {
    if (ended || failed) return;
    receivedResult = true;
    if (!continuous) {
      // A phone session captures one utterance. Some mobile recognizers retain
      // earlier hypotheses in results; the latest hypothesis replaces them.
      const latest = event.results[event.results.length - 1];
      if (!latest) return;
      const text = latest[0].transcript.trim();
      if (latest.isFinal) finalText = text;
      onTranscript(text);
      return;
    }
    const finals = [];
    const interim = [];
    // Results include earlier segments in this session. Rebuild, do not duplicate.
    for (let i = 0; i < event.results.length; i++) {
      (event.results[i].isFinal ? finals : interim).push(event.results[i][0].transcript.trim());
    }
    finalText = finals.join(' ').trim();
    onTranscript([...finals, ...interim].join(' ').trim());
  };
  recognition.onerror = event => {
    if (ended) return;
    if (onUnavailable && !stopping && !receivedResult && ['network', 'service-not-allowed', 'language-not-supported'].includes(event.error)) {
      ended = true;
      onUnavailable();
      return;
    }
    failed = true;
    onState('idle');
    onMessage(speechErrorMessage(event.error));
  };
  recognition.onend = () => {
    if (ended) return;
    ended = true;
    onState('idle');
    if (failed) return; // Keep the error visible; don't send partial failed speech.
    if (finalText) onComplete(finalText);
    else onMessage('Listening ended without recognized words. Check your microphone, or try this page in Google Chrome.');
  };
  return {
    start() {
      onState('starting');
      onMessage('Starting microphone — allow access if your browser asks.');
      try { recognition.start(); } catch {
        ended = true;
        onState('idle');
        onMessage('The browser could not start speech recognition. Try again or open this page in Google Chrome.');
      }
    },
    stop() {
      if (ended || failed) return;
      stopping = true;
      onState('stopping');
      onMessage('Finishing dictation…');
      try { recognition.stop(); } catch { /* onstart will stop a pending session */ }
    },
    dispose() {
      ended = true;
      recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null;
      try { recognition.abort(); } catch { /* already stopped */ }
    }
  };
}
