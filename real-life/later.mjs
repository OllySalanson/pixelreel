// Started with --import: the clock of the program it is started with reads LATER_AT as it begins, and goes on from there.
const shift = Date.parse(process.env.LATER_AT) - Date.now(), Real = Date;
globalThis.Date = class Date extends Real {
  constructor(...given) { if (given.length) super(...given); else super(Real.now() + shift); }
  static now() { return Real.now() + shift; }
};
