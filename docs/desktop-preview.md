# Windows preview

Build with `npm run desktop:package`. The portable executable is `release/SMILES-Windows-Preview.exe`; it requires no installer or administrator privileges. The local website serves that exact file only when it exists. Do not publish it as a working hosted product until a backend is deployed and configured.

Launch the executable and click the external text field where you want to write. Click the green center or press Ctrl+Space to record. The center turns red while the microphone is listening. Click again or press Ctrl+Space to stop. The center returns to green while SMILES finishes inserting the result. Drag the dark rim to move the badge. Right-click the center for status, Copy last dictation, or Quit SMILES. First use requests microphone permission. Each recording is limited to 25 seconds.

The backend URL is retained in the desktop user settings file from earlier previews. It contains no API keys. Current default is http://127.0.0.1:3000. Keep `npm run dev` running for local testing. Both clients reuse `src/services/engineAdapter.ts`. The desktop adapter uses narrow IPC rather than a browser CORS bypass.

Server speech uses Sarvam when SARVAM_API_KEY is configured. Otherwise it uses Gemini audio transcription with the existing server key. This is a preview fallback; browser Web Speech remains unchanged. Audio is sent only after recording stops. Short requests are limited to two concurrent calls and twenty per minute per server process. These are not a persistent spending cap; add deployment abuse controls before public hosting.

The executable is unsigned. Login startup, installer signing, long-session streaming and public hosting are outstanding. Automatic insertion supports ordinary desktop text inputs at the same Windows privilege level. Web applications that intercept keyboard input may require Copy/Paste. Do not switch fields while dictation processes: Windows focus handles cannot distinguish every field inside a browser tab. Newlines/tabs are flattened to spaces to prevent accidental submission or navigation. Test microphone hardware, Windows privacy permission denial, shortcut conflict, Unicode clipboard paste, offline backend and app exit on a real Windows session. Build success is not proof of those interactive behaviors.

Version 0.1.1 adds Windows insertion. `node scripts/check-insertion.cjs` verifies exact Unicode in a temporary native text field and single-use target behavior. No microphone is used by this test.

Additional verification: `electron scripts/check-badge-insertion.cjs` opens a separate Chromium process with a text input, switches focus to a test badge, captures the remembered target, and verifies the exact Unicode result after native insertion. Passed. This checks browser input and badge focus return, not a live microphone or the Google website. `node scripts/check-insertion-focus.cjs` separately confirms switching applications blocks insertion.
