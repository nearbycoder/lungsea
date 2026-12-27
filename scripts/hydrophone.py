"""Edit the keeper's spoken survey and render tiny waveform previews."""
from array import array
from math import sqrt
from pathlib import Path
from subprocess import run
import json

dest = Path('site/sound')
source = Path('.work/sound')
envelopes = {}
for name, call, start, length, lead in [
    ('dew', 'pip', .44, 5.86, 1.7),
    ('curl', 'drum', 7.21, 6.8, 2.6),
    ('kit', 'glass', 15.2, 6.6, 2.93),
    ('fourth', 'pulse', 23.44, 13.55, .75)
]:
    spoken = source / 'keeper.wav'
    target = dest / (name+'.mp3')
    cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-ss', str(start), '-t', str(length),
           '-i', str(spoken), '-i', str(dest / (call+'.mp3')), '-i', str(dest / 'water.mp3')]
    # Align all stems at 44.1 kHz. The thump in the fourth clip repeats
    # inside the pause, between the keeper's description and her discovery.
    graph = [
        '[0:a]aformat=sample_rates=44100:channel_layouts=mono,highpass=f=85,'
        'loudnorm=I=-17:TP=-2:LRA=8,aresample=44100,adelay='+str(int(1000*lead))+':all=1[voice]',
        '[2:a]aformat=sample_rates=44100:channel_layouts=mono,volume=.41,'
        'afade=t=in:d=0.22,afade=t=out:st='+str(length+lead-1.2)+':d=1[water]'
    ]
    parts = '[voice][water]'
    if name == 'fourth':
        beats = [80, 3960, 5900, 8120, 10270, 12390]
        graph.append('[1:a]asplit='+str(len(beats))+''.join('[p'+str(n)+']' for n in beats))
        for n in beats:
            graph.append(f'[p{n}]adelay={n}:all=1,volume=.88[b{n}]')
            parts += f'[b{n}]'
        n = len(beats)+2
    else:
        graph.append('[1:a]volume=.87[call]')
        parts += '[call]'
        n = 3
    graph.append(parts+f'amix=inputs={n}:duration=first:normalize=0,'
                 'alimiter=limit=.855:level=false:latency=true')
    run(cmd+['-filter_complex', ';'.join(graph), '-map_metadata', '-1', '-ac', '1', '-ar', '44100',
             '-codec:a', 'libmp3lame', '-b:a', '96k', str(target)], check=True)
    samples = array('f', run(['ffmpeg','-v','error','-i',str(target),'-ar','4000','-f','f32le','-'],
                      capture_output=True,check=True).stdout)
    width = len(samples)//42
    bars = [sqrt(sum(x*x for x in samples[i*width:(i+1)*width])/width) for i in range(42)]
    envelopes[name] = [round((v/max(bars))**.61 * 95)+5 for v in bars]

Path('site/waves.js').write_text('// Sampled from the four edited sound files.\nexport const waves='+
    json.dumps(envelopes,indent=0).replace(',\n',', ').replace('[\n','[').replace('\n]',']')+'\n')
