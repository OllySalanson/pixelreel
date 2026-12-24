import sys
p=sys.argv[1]; s=open(p).read(); a="px.toned(tone, th.back ?? 0, () => drawThing(t, px, th, look, th.index)); };"; assert s.count(a)==1, s.count(a)
open(p,'w').write(s.replace(a,"{ globalThis.__before?.(th, px, (q) => q.toned(tone, th.back ?? 0, () => drawThing(t, q, th, look, th.index))); px.toned(tone, th.back ?? 0, () => drawThing(t, px, th, look, th.index)); } };"))
