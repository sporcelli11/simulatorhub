// Rete · collegamento diretto WebRTC tra schermo e un telefono (docs/MULTISPORT_ARCHITECTURE.md §5.3).
// Due canali: «ctl» affidabile e ordinato (JSON di controllo, candidati, ritorni) e «fast» non ordinato senza
// ritrasmissioni (campioni binari a 60 Hz). Lo schermo fa l'offerta, il telefono risponde; i candidati ICE viaggiano
// attraverso la segnalazione (sendSignal). RTCPeerConnection e timer iniettabili.
// Ogni collegamento ha un identificativo `lid` scritto in tutti i messaggi di segnalazione: una risposta o un candidato
// di un collegamento vecchio non tocca quello nuovo. Se il collegamento non si apre (ICE fallito, descrizione rifiutata,
// tempo scaduto) parte onFail una volta sola: chi lo usa decide se riprovare (prima era un'attesa infinita).

export const DEFAULT_ICE = Object.freeze([{ urls: 'stun:stun.cloudflare.com:3478' }]);
// byte in coda sul canale veloce oltre cui un campione si scarta: ~2 KB = ~40 campioni (~0,7 s). Prova L2 del 29/11:
// con 64 KB, dopo lo stacco della Wi-Fi arrivavano campioni vecchi di 7–8 s (in coda per ~20 s); un campione vecchio
// non serve a niente, meglio perderlo.
export const FAST_BUFFER_MAX = 2048;

export const OPEN_TIMEOUT_MS = 15000;

export function createRtcLink({ offerer, lid, sendSignal, iceServers = DEFAULT_ICE,
  onOpen = () => {}, onClose = () => {}, onFail = () => {}, onCtl = () => {}, onFast = () => {}, onState = () => {},
  RTCPeerConnectionImpl = globalThis.RTCPeerConnection, timers = globalThis, openTimeoutMs = OPEN_TIMEOUT_MS, fastBufferMax = FAST_BUFFER_MAX } = {}){
  const pc = new RTCPeerConnectionImpl({ iceServers });
  let ctl = null, fast = null, open = false, everOpen = false, closed = false, failed = false, remoteSet = false, pendingIce = [];
  const signal = data => sendSignal({ lid, ...data });
  const timer = timers.setTimeout(() => fail('tempo'), openTimeoutMs);
  function fail(why){
    if (failed || closed || everOpen) return;
    failed = true;
    timers.clearTimeout(timer);
    shutdown();
    onFail(why);
  }
  function shutdown(){ closed = true; try { ctl?.close(); fast?.close(); pc.close(); } catch { /* */ } }

  const check = () => {
    const both = ctl?.readyState === 'open' && fast?.readyState === 'open';
    if (both && !open){ open = true; everOpen = true; timers.clearTimeout(timer); onOpen(); }
    if (!both && open){ open = false; onClose('canale'); }
  };
  const wire = ch => {
    ch.binaryType = 'arraybuffer';
    ch.onopen = check;
    ch.onclose = check;
    ch.onmessage = ev => (ch.label === 'ctl' ? onCtl(ev.data) : onFast(ev.data));
    if (ch.label === 'ctl') ctl = ch; else if (ch.label === 'fast') fast = ch;
    check();
  };

  pc.onicecandidate = ev => { if (ev.candidate) signal({ ice: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate }); };
  pc.onconnectionstatechange = () => {
    onState(pc.connectionState);
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed'){
      if (open){ open = false; onClose(pc.connectionState); }
      else if (!everOpen) fail(pc.connectionState === 'failed' ? 'ice' : 'chiuso');
    }
  };
  pc.ondatachannel = ev => wire(ev.channel);

  async function start(){
    if (!offerer) return;
    try {
      wire(pc.createDataChannel('ctl', { ordered: true }));
      wire(pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }));
      await pc.setLocalDescription(await pc.createOffer());
      signal({ sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
    } catch { fail('offerta'); }
  }

  /** Restituisce false se il messaggio è di un altro collegamento (lid diverso) e viene ignorato. */
  async function handleSignal(data){
    if (closed || !data || data.lid !== lid) return false;
    try {
      if (data.sdp){
        await pc.setRemoteDescription(data.sdp);
        remoteSet = true;
        for (const c of pendingIce.splice(0)) await pc.addIceCandidate(c).catch(() => {});
        if (data.sdp.type === 'offer'){
          await pc.setLocalDescription(await pc.createAnswer());
          signal({ sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
        }
      } else if (data.ice){
        if (remoteSet) await pc.addIceCandidate(data.ice).catch(() => {});
        else pendingIce.push(data.ice);
      }
    } catch { fail('descrizione'); }
    return true;
  }

  /** Percorso scelto da ICE: host (rete locale), srflx/prflx (attraverso il router), relay (TURN). */
  async function path(){
    try {
      const stats = await pc.getStats();
      let pair = null;
      stats.forEach(s => { if (s.type === 'transport' && s.selectedCandidatePairId) pair = stats.get(s.selectedCandidatePairId); });
      if (!pair) stats.forEach(s => { if (s.type === 'candidate-pair' && s.state === 'succeeded' && (s.nominated || s.selected)) pair = s; });
      if (!pair) return null;
      const local = stats.get(pair.localCandidateId), remote = stats.get(pair.remoteCandidateId);
      return { local: local?.candidateType ?? null, remote: remote?.candidateType ?? null, protocol: local?.protocol ?? null,
        rttMs: Number.isFinite(pair.currentRoundTripTime) ? Math.round(pair.currentRoundTripTime*1000) : null };
    } catch { return null; }
  }

  return {
    start, handleSignal, path, lid,
    get open(){ return open; },
    get state(){ return pc.connectionState; },
    sendCtl(obj){ if (ctl?.readyState !== 'open') return false; try { ctl.send(JSON.stringify(obj)); return true; } catch { return false; } },
    sendFast(buf){
      if (fast?.readyState !== 'open' || fast.bufferedAmount > fastBufferMax) return false;
      try { fast.send(buf); return true; } catch { return false; }
    },
    close(){ timers.clearTimeout(timer); const was = open; open = false; shutdown(); if (was) onClose('chiuso'); },
  };
}
