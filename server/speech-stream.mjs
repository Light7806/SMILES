/* Sarvam live WebSocket streaming disabled:
import {WebSocket, WebSocketServer} from 'ws';
import {CHEMISTRY_KEYTERMS} from './speech.mjs';

export function installSpeechStream(server, {key = process.env.SARVAM_API_KEY, reserve}) {
  const sockets = new WebSocketServer({noServer: true, maxPayload: 32000});
  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname !== '/api/v1/speech/live') return;
    if (!key) { socket.end('HTTP/1.1 503 Service Unavailable\r\n\r\n'); return; }
    sockets.handleUpgrade(request, socket, head, client => sockets.emit('connection', client));
  });
  sockets.on('connection', async client => {
    let upstream;
    let ending = false;
    let finalReceived = false;
    let latestPartial = '';
    let flushTimer;
    let bytes = 0;
    const send = message => { if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(message)); };
    const clearTimers = () => { clearTimeout(timer); clearTimeout(flushTimer); };
    const fail = message => { clearTimers(); send({event: 'error', message}); client.close(); };
    const completeWith = text => {
      if (finalReceived) return;
      finalReceived = true;
      clearTimers();
      send({event: 'transcript.final', text});
      client.close();
    };
    const timer = setTimeout(() => fail('Recording time limit reached. Please start another dictation.'), 45000);
    client.on('error', () => client.close());
    client.on('close', () => { clearTimers(); upstream?.terminate(); });
    try {
      await reserve();
      if (client.readyState !== WebSocket.OPEN) return;
      const sarvamModel = process.env.SARVAM_MODEL || 'saaras:v4';
      const params = new URLSearchParams({
        language_code: process.env.SARVAM_LANGUAGE || 'en-IN',
        model: sarvamModel,
        stream_type: process.env.SARVAM_STREAM_TYPE || 'fast',
        mode: process.env.SARVAM_MODE || 'transcribe',
        endpointing: 'manual',
        encoding: 'linear16',
        sample_rate: '16000',
      });
      if (sarvamModel === 'saaras:v4') {
        params.set('keyterms', JSON.stringify(CHEMISTRY_KEYTERMS.slice(0, 50)));
      }
      upstream = new WebSocket(`wss://api.sarvam.ai/speech-to-text-realtime/ws?${params}`, {headers: {'api-subscription-key': key}, handshakeTimeout: 8000});
      upstream.on('open', () => { upstream.send(JSON.stringify({event: 'speech_start'})); send({event: 'ready'}); });
      upstream.on('error', () => fail('Live speech connection failed. Please retry.'));
      upstream.on('close', () => {
        if (ending && !finalReceived && latestPartial.trim()) completeWith(latestPartial.trim());
        else client.close();
      });
      upstream.on('message', data => {
        try {
          const message = JSON.parse(data.toString());
          if (message.event === 'transcript.partial') {
            if (typeof message.text === 'string' && message.text.trim()) latestPartial = message.text.trim();
            send({event: 'transcript.partial', text: message.text});
          } else if (message.event === 'transcript.final') {
            const text = (typeof message.text === 'string' && message.text.trim()) ? message.text.trim() : latestPartial.trim();
            completeWith(text);
          } else if (message.event === 'session.end' && ending && !finalReceived) {
            completeWith(latestPartial.trim());
          } else if (message.event === 'error') {
            if (ending && latestPartial.trim()) completeWith(latestPartial.trim());
            else fail('Live speech service could not process this recording.');
          }
        } catch { fail('Invalid live speech response.'); }
      });
      client.on('message', (data, binary) => {
        if (ending || upstream.readyState !== WebSocket.OPEN) return;
        if (binary) {
          bytes += data.length;
          if (bytes > 16000 * 2 * 30 || data.length % 2) { fail('Recording limit reached.'); return; }
          upstream.send(JSON.stringify({event: 'audio_input', audio: data.toString('base64')}));
        } else if (data.toString() === 'stop') {
          ending = true;
          upstream.send(JSON.stringify({event: 'speech_end'}));
          upstream.send(JSON.stringify({event: 'end'}));
          flushTimer = setTimeout(() => {
            if (!finalReceived) completeWith(latestPartial.trim());
          }, 2500);
        }
      });
    } catch (error) { fail(error.quotaStatus ? error.message : 'Live dictation is unavailable.'); }
  });
}
*/
export function installSpeechStream() {}
