// The lines Peter reads to be kept here (service/spoken.mjs says which, and why), as a reel only so that `npm run voices answers/voice` can read them. Nobody is shown it.
import { spokenLines } from '../../service/spoken.mjs';

export default { title: 'The answers, as they are said now', scenes: spokenLines().map((say) => ({ title: 'A line', caption: 'As it is said now.', say, picture: { type: 'big', text: 'SAID' } })) };
