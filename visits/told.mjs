// what the writer would be told of the reels before, one line a time
const { Reels } = await import(`${process.cwd()}/service/reels.mjs`);
const chain = Reels.prototype.chain;
Reels.prototype.chain = async function told(...args) { const got = await chain.apply(this, args); console.log(`CHAIN ${JSON.stringify(got.map(({ title, scenes, notes }) => ({ title, scenes: scenes.length, notes })))}`); return got; };
