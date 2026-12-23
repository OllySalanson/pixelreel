import { askAll } from './vs.mjs';
await askAll([
  ['prices', 'Why do prices end in 99?'],
  ['review', 'how do I answer a bad google review of my shop'],
  ['returns', 'Explain our returns policy to customers. You can return anything within 30 days if it is unused and you have the receipt. We refund to the same card. Sale items can be exchanged but not refunded, unless they are faulty. Earrings, underwear and opened food cannot be returned, unless faulty. If something is faulty, bring it back and we will repair it, replace it or give your money back. Online orders can be returned by post within 14 days of arriving; you pay the postage unless the item is faulty.']
]);
