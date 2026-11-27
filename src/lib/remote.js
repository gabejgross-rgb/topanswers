// Ways for the host to control the board from somewhere else:
//
// 1. Phone remote (any device, any network that allows it): a direct WebRTC link via PeerJS.
//    The board registers as peer "top-answers-v1-<CODE>" on PeerJS's free public broker, the
//    phone connects to it, and from then on game state / taps flow device-to-device.
//    Works on static hosting (Netlify) and locally - no server of our own.
// 2. Host key window (same browser only): a BroadcastChannel between two tabs/windows.
import { useCallback, useEffect, useRef, useState } from 'react';
import Peer from 'peerjs';

/* global __LAN_URL__ */
const PEER_PREFIX = 'top-answers-v1-';
const CODE_KEY = 'top-answers.remote-code';
const ENABLED_KEY = 'top-answers.remote-enabled';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I/L confusion
const NETWORK_ERRORS = new Set(['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected']);

export const REMOTE_ACTIONS = new Set(['SWAP_QUESTION', 'SHOW_QUESTION', 'BUZZ', 'REVEAL', 'MISS', 'PLAY_OR_PASS', 'REVEAL_ALL', 'NEXT_ROUND', 'UNDO']);

const makeCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

export const normalizeCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

function storedCode() {
  let code = sessionStorage.getItem(CODE_KEY);
  if (!code) {
    code = makeCode();
    sessionStorage.setItem(CODE_KEY, code);
  }
  return code;
}

/** The link a phone should open. Swaps "localhost" for this PC's Wi-Fi address in dev. */
export function remoteUrl(code) {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const lan = typeof __LAN_URL__ !== 'undefined' ? __LAN_URL__ : null;
  const base = local && lan ? `${lan}/` : `${window.location.origin}${window.location.pathname}`;
  return `${base}?remote=${code}`;
}

/**
 * Board side. Starts listening for phones once enabled (and automatically after a reload if it
 * was enabled before), sends every game change to connected phones, and dispatches their taps.
 */
export function useBoardRemote(game, dispatch) {
  const [enabled, setEnabled] = useState(() => sessionStorage.getItem(ENABLED_KEY) === '1');
  const [code, setCode] = useState(storedCode);
  const [status, setStatus] = useState('off'); // off | connecting | ready | error
  const [remotes, setRemotes] = useState(0);
  const conns = useRef(new Set());
  const latest = useRef(game);
  latest.current = game;

  const enable = useCallback(() => {
    sessionStorage.setItem(ENABLED_KEY, '1');
    setEnabled(true);
  }, []);

  const newCode = useCallback(() => {
    const c = makeCode();
    sessionStorage.setItem(CODE_KEY, c);
    setCode(c);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    let peer;
    let retry;
    let disposed = false;
    let idTaken = 0;

    const start = () => {
      if (disposed) return;
      setStatus('connecting');
      peer = new Peer(PEER_PREFIX + code, { debug: 0 });
      peer.on('open', () => { idTaken = 0; setStatus('ready'); });
      peer.on('connection', (conn) => {
        const drop = () => {
          conns.current.delete(conn);
          setRemotes(conns.current.size);
        };
        conn.on('open', () => {
          conns.current.add(conn);
          setRemotes(conns.current.size);
          conn.send({ type: 'state', game: latest.current });
        });
        conn.on('data', (msg) => {
          // The phone says hello once its end is open; a state sent only on 'open' can be dropped.
          if (msg?.type === 'hello') conn.send({ type: 'state', game: latest.current });
          if (msg?.type === 'action' && REMOTE_ACTIONS.has(msg.action?.type)) dispatch(msg.action);
        });
        conn.on('close', drop);
        conn.on('error', drop);
      });
      peer.on('disconnected', () => {
        if (!disposed && !peer.destroyed) peer.reconnect();
      });
      peer.on('error', (err) => {
        if (disposed) return;
        if (err.type === 'unavailable-id') {
          // Usually our own previous session (page reload) that the broker hasn't released yet.
          peer.destroy();
          if (++idTaken <= 4) retry = setTimeout(start, 2500);
          else newCode();
        } else if (NETWORK_ERRORS.has(err.type) || err.type === 'browser-incompatible') {
          setStatus('error');
          peer.destroy();
          retry = setTimeout(start, 5000);
        }
      });
    };

    start();
    return () => {
      disposed = true;
      clearTimeout(retry);
      peer?.destroy();
      conns.current.clear();
      setRemotes(0);
      setStatus('off');
    };
  }, [enabled, code, dispatch, newCode]);

  useEffect(() => {
    for (const conn of conns.current) if (conn.open) conn.send({ type: 'state', game });
  }, [game]);

  return { enabled, enable, code, status, remotes, url: remoteUrl(code) };
}

/** Phone side: connects to the board with this code, keeps reconnecting, returns a send function. */
export function usePhoneRemote(code, onState) {
  const [status, setStatus] = useState('connecting'); // connecting | connected | waiting | error
  const connRef = useRef(null);

  useEffect(() => {
    if (!code) return undefined;
    let timer;
    let disposed = false;
    const peer = new Peer({ debug: 0 });

    const schedule = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(connect, ms);
    };

    function connect() {
      if (disposed || peer.destroyed || !peer.open) return;
      connRef.current?.close();
      const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
      connRef.current = conn;
      const openTimeout = setTimeout(() => {
        if (!conn.open && !disposed) { setStatus('waiting'); schedule(1000); }
      }, 8000);
      conn.on('open', () => {
        clearTimeout(openTimeout);
        setStatus('connected');
        conn.send({ type: 'hello' });
      });
      conn.on('data', (msg) => { if (msg?.type === 'state') onState(msg.game); });
      conn.on('close', () => {
        clearTimeout(openTimeout);
        if (!disposed && connRef.current === conn) { setStatus('waiting'); schedule(2000); }
      });
    }

    peer.on('open', connect);
    peer.on('disconnected', () => { if (!disposed && !peer.destroyed) peer.reconnect(); });
    peer.on('error', (err) => {
      if (disposed) return;
      if (err.type === 'peer-unavailable') { setStatus('waiting'); schedule(3000); }
      else if (NETWORK_ERRORS.has(err.type) || err.type === 'browser-incompatible') setStatus('error');
    });

    // A phone that was asleep comes back with a dead link: reconnect right away.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !connRef.current?.open) {
        if (peer.disconnected && !peer.destroyed) peer.reconnect();
        else schedule(0);
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      peer.destroy();
      connRef.current = null;
    };
  }, [code, onState]);

  const send = useCallback((action) => {
    const conn = connRef.current;
    if (conn?.open) conn.send({ type: 'action', action });
  }, []);

  return { status, send };
}

/* ---------------- Host key window (same browser) ---------------- */

const CHANNEL = 'top-answers-host';

export function openHostKey() {
  window.open(`${window.location.pathname}?host`, 'top-answers-host', 'width=520,height=760');
}

/** Board side of the same-browser host key window. */
export function useHostKeyBroadcast(game, dispatch) {
  const channel = useRef(null);
  const latest = useRef(game);
  latest.current = game;

  useEffect(() => {
    if (!('BroadcastChannel' in window)) return undefined;
    const ch = new BroadcastChannel(CHANNEL);
    channel.current = ch;
    ch.onmessage = (e) => {
      const msg = e.data;
      if (msg?.type === 'hello') ch.postMessage({ type: 'state', game: latest.current });
      if (msg?.type === 'action' && REMOTE_ACTIONS.has(msg.action?.type)) dispatch(msg.action);
    };
    return () => ch.close();
  }, [dispatch]);

  useEffect(() => {
    channel.current?.postMessage({ type: 'state', game });
  }, [game]);
}

/** Host key window side. */
export function useHostKeyClient(onState) {
  const channel = useRef(null);
  useEffect(() => {
    if (!('BroadcastChannel' in window)) return undefined;
    const ch = new BroadcastChannel(CHANNEL);
    channel.current = ch;
    ch.onmessage = (e) => {
      if (e.data?.type === 'state') onState(e.data.game);
    };
    ch.postMessage({ type: 'hello' });
    return () => ch.close();
  }, [onState]);
  return useCallback((action) => channel.current?.postMessage({ type: 'action', action }), []);
}
