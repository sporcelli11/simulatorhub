// Rete · collegamento diretto WebRTC tra schermo e un telefono (docs/MULTISPORT_ARCHITECTURE.md §5.3).
// Due canali: «ctl» affidabile e ordinato (JSON di controllo, candidati, ritorni) e «fast» non ordinato senza
// ritrasmissioni (campioni binari a 60 Hz). Lo schermo fa l'offerta, il telefono risponde; i candidati ICE viaggiano
// attraverso la segnalazione (sendSignal). RTCPeerConnection iniettabile.

export const DEFAULT_ICE = Object.freeze([{ urls: 'stun:stun.cloudflare.com:3478' }]);
const FAST_BUFFER_MAX = 64*1024;     // byte in coda sul canale veloce oltre cui un campione si scarta (è comunque «perdibile»)

export function createRtcLink({ offerer, sendSignal, iceServers = DEFAULT_ICE,
  onOpen = () => {}, onClose = () => {}, onCtl = () => {}, onFast = () => {}, onState = () => {},
  RTCPeerConnectionImpl = globalThis.RTCPeerConnection } = {}){
  const pc = new RTCPeerConnectionImpl({ iceServers });
  let ctl = null, fast = null, open = false, closed = false, remoteSet = false, pendingIce = [];

  const check = () => {
    const both = ctl?.readyState === 'open' && fast?.readyState === 'open';
    if (both && !open){ open = true; onOpen(); }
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

  pc.onicecandidate = ev => { if (ev.candidate) sendSignal({ ice: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate }); };
  pc.onconnectionstatechange = () => {
    onState(pc.connectionState);
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed'){ if (open){ open = false; onClose(pc.connectionState); } }
  };
  pc.ondatachannel = ev => wire(ev.channel);

  async function start(){
    if (!offerer) return;
    wire(pc.createDataChannel('ctl', { ordered: true }));
    wire(pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }));
    await pc.setLocalDescription(await pc.createOffer());
    sendSignal({ sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
  }

  async function handleSignal(data){
    if (closed || !data) return;
    if (data.sdp){
      await pc.setRemoteDescription(data.sdp);
      remoteSet = true;
      for (const c of pendingIce.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      if (data.sdp.type === 'offer'){
        await pc.setLocalDescription(await pc.createAnswer());
        sendSignal({ sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
      }
    } else if (data.ice){
      if (remoteSet) await pc.addIceCandidate(data.ice).catch(() => {});
      else pendingIce.push(data.ice);
    }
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
    start, handleSignal, path,
    get open(){ return open; },
    get state(){ return pc.connectionState; },
    sendCtl(obj){ if (ctl?.readyState !== 'open') return false; try { ctl.send(JSON.stringify(obj)); return true; } catch { return false; } },
    sendFast(buf){
      if (fast?.readyState !== 'open' || fast.bufferedAmount > FAST_BUFFER_MAX) return false;
      try { fast.send(buf); return true; } catch { return false; }
    },
    close(){ closed = true; try { ctl?.close(); fast?.close(); pc.close(); } catch { /* */ } if (open){ open = false; onClose('chiuso'); } },
  };
}
