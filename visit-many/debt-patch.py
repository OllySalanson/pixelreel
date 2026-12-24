p='scripts/flow-stand.mjs'; s=open(p).read()
a="  const name = examplePicked(askedIn(source));\n  const reel = await read(name, 'reel.json');\n"; assert s.count(a)==1
s=s.replace(a,"""  const ANSWERS = [['small debt', 'how-does-a-small-debt-grow-so-big'], ['banks make', 'how-do-banks-make-money-from-savings'], ['is the cloud', 'what-actually-is-the-cloud'], ['insurance make', 'how-does-insurance-make-any-money'], ['no wire', 'how-does-a-phone-charge-with-no-wire']];
  const answer = ANSWERS.find(([words]) => askedIn(source).includes(words))?.[1], name = answer ? 'volcano' : examplePicked(askedIn(source));
  const reel = await read(name, 'reel.json');
  if (answer) {
    const { says } = JSON.parse(await readFile(new URL('../answers/index.json', import.meta.url), 'utf8'))[answer];
    if (/said before/.test(askedIn(source))) says[says.length - 1] = 'Pay more than the minimum, pay on time, and ask early for help. Then the balance falls instead of growing.';
    reel.title = 'In short'; reel.scenes = says.map((say, i) => ({ ...reel.scenes[i % reel.scenes.length], say, title: `Part ${i + 1}`, caption: say.split('. ')[0].slice(0, 60) }));
  }
""")
b="const text = scene.say ?? scene.caption, clip = manifest.clips.find((c) => c.text === text);"; assert s.count(b)==1
s=s.replace(b,"const text = scene.say ?? scene.caption, clip = manifest.clips.find((c) => c.text === text) ?? { ...manifest.clips[i % manifest.clips.length], text };")
c="  throw new Error('not one of the examples');"; assert s.count(c)==1
s=s.replace(c,"  return 'volcano';")
open(p,'w').write(s)
