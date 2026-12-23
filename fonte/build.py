# Monta o jogo num arquivo só (../index.html) a partir dos arquivos desta pasta.
# Uso: python3 build.py
import os
D = os.path.dirname(os.path.abspath(__file__)); r = lambda f: open(os.path.join(D, f), encoding='utf-8').read()
t = r('template.html')
data = r('data.js') + "\n" + r('world.js') + "\n" + r('nat.js')
ui = r('ui.js')
out = t.replace('/*THREE*/', '/* three.js r128 — MIT License, (c) 2010-2021 three.js authors */\n' + r('three.min.js')).replace('/*DATA*/', data).replace('/*ENGINE*/', r('engine.js')).replace('/*UI*/', ui[:ui.rstrip().rfind('}')] + r('online.js') + r('ntui.js') + r('home3d.js') + r('careerui.js') + r('venue.js') + '\n}\n')
open(os.path.join(D, '..', 'index.html'), 'w', encoding='utf-8').write(out); print(len(out))
