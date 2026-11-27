import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { JoinRemote, LocalController, PhoneController } from './screens/Controller.jsx';
import { normalizeCode } from './lib/remote.js';
import { unlockAudio } from './lib/sound.js';
import './styles.css';

// ?host          -> answer key window on the same device as the board
// ?remote=CODE   -> phone remote connected to the board with that code
// ?remote        -> ask for the code
const params = new URLSearchParams(window.location.search);
const remoteCode = normalizeCode(params.get('remote'));

let root;
if (params.has('remote')) root = remoteCode.length >= 4 ? <PhoneController code={remoteCode} /> : <JoinRemote />;
else if (params.has('host')) root = <LocalController />;
else root = <App />;

// Wake up audio on every tap/keypress (required by iPhone Safari; harmless elsewhere).
window.addEventListener('pointerdown', unlockAudio, { passive: true });
window.addEventListener('keydown', unlockAudio);

createRoot(document.getElementById('root')).render(<React.StrictMode>{root}</React.StrictMode>);
