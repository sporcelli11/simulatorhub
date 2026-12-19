import sys, wave, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel('medium', device='cpu', compute_type='int8')
for f in sys.argv[1:]:
    w = wave.open(f); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    segs, _ = m.transcribe(a, language='it', word_timestamps=True, vad_filter=False)
    print('==', f)
    for s in segs:
        print(f'  {s.start:5.2f}-{s.end:5.2f} {s.text}')
        for wd in s.words or []: print(f'       {wd.start:5.2f}-{wd.end:5.2f} {wd.word}')
