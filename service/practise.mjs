// The rules every question is read by, what trouble it may hint at and what it wishes for, are hundreds of patterns, each made the first time it is used: 0.6 seconds of the one
// thread for the first question after the service woke, which its visitor waited (25 Dec 2026). So one of nobody's is read first, while nobody is waiting (calm.mjs).
import { putsAway } from './moment.mjs';
import { impersonal, timeless } from './saved.mjs';
import { wishIn } from './wishes.mjs';

const OF_NOBODYS = ['Why does a kettle whistle as it boils?', 'How do snails cross a road at night, read by Peter please'];

/** Reads them as a visitor's are read, with room between for whoever asks for something. */
export async function practise({ languages = [], narrators = [] } = {}) {
  for (const words of OF_NOBODYS) {
    for (const read of [() => wishIn({ notes: [words] }, { languages, narrators }), () => impersonal(words) && timeless(words), async () => { await putsAway([words], {}, {}); }]) {
      await read();
      await new Promise((ok) => { setImmediate(ok); });
    }
  }
}
