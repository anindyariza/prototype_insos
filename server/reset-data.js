import { resetState, STATE_FILE } from './store.js';

resetState();
console.log('Data simulasi dikembalikan ke awal: ' + STATE_FILE);
