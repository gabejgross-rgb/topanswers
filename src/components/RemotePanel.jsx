import { useEffect, useMemo } from 'react';
import qrcode from 'qrcode-generator';
import { openHostKey } from '../lib/remote.js';

const STATUS_TEXT = {
  off: 'Starting…',
  connecting: 'Getting ready…',
  ready: 'Ready: scan the code with your phone',
  error: "Can't reach the pairing service. Check the internet connection; retrying…",
};

/** Modal on the board that pairs a phone as the host's remote. */
export default function RemotePanel({ remote, onClose }) {
  const { enable, code, status, remotes, url } = remote;

  useEffect(() => { enable(); }, [enable]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const svg = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    return qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  }, [url]);

  const isLocalOnly = url.includes('://localhost') || url.includes('://127.0.0.1');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card remote-panel" role="dialog" aria-label="Phone remote" onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-ghost modal-close" onClick={onClose} aria-label="Close">✕</button>
        <h2>Phone remote</h2>
        <p className="hint">Run the game from your phone: buzz-ins, reveals, strikes, and the hidden answers, all in your hand.</p>

        <div className="remote-body">
          {/* SVG markup is generated locally by qrcode-generator from our own URL */}
          <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />
          <div className="remote-info">
            <div className="remote-code-label">Room code</div>
            <div className="remote-code">{code}</div>
            <p className="remote-url">{url}</p>
            <p className={`remote-status status-${status}`}>
              {remotes > 0 ? `${remotes} phone${remotes === 1 ? '' : 's'} connected ✓` : STATUS_TEXT[status]}
            </p>
          </div>
        </div>

        <ol className="remote-steps">
          <li>Point your phone's camera at the code and open the link.</li>
          <li>Or open Top Answers on the phone, tap <b>Use as phone remote</b>, and enter <b>{code}</b>.</li>
        </ol>
        {isLocalOnly && <p className="warn small">This PC's Wi-Fi address couldn't be found, so phones may not be able to open this link.</p>}
        <p className="hint small">Both devices need internet access to pair. Keep this board open; the phone reconnects automatically if it sleeps.</p>

        <div className="modal-actions">
          <button className="btn" onClick={() => { openHostKey(); onClose(); }}>Answer key window on this device</button>
          <button className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
