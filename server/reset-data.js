import 'dotenv/config';
import { initFirestoreClient } from './firebase.js';
import { resetState, seedFirestore, STATE_FILE } from './store.js';

const client = initFirestoreClient();
if (client.enabled) {
  await seedFirestore(client.db);
  console.log('Data simulasi Cloud Firestore dikembalikan ke awal: ' + client.projectId + '/' + client.databaseId);
} else {
  resetState();
  console.log('Data simulasi lokal dikembalikan ke awal: ' + STATE_FILE);
}
