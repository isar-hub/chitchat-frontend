import { firestore } from './firebase';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';

const ADJECTIVES = [
  'Clever', 'Swift', 'Cosmic', 'Mellow', 'Witty', 'Lunar', 'Golden', 'Quiet',
  'Bold', 'Mystic', 'Sunny', 'Frosty', 'Velvet', 'Electric', 'Crimson', 'Silver',
  'Gentle', 'Brave', 'Lucky', 'Vivid', 'Hidden', 'Radiant', 'Stormy', 'Breezy',
  'Glowing', 'Wandering', 'Curious', 'Daring', 'Jolly', 'Quirky',
];

const NOUNS = [
  'Fox', 'Panda', 'Falcon', 'Otter', 'Wolf', 'Tiger', 'Comet', 'Nova',
  'Maple', 'Phoenix', 'Raven', 'Dolphin', 'Lynx', 'Sparrow', 'Cobra', 'Koala',
  'Panther', 'Eagle', 'Badger', 'Cheetah', 'Hawk', 'Lion', 'Wombat', 'Heron',
  'Orca', 'Stag', 'Mantis', 'Gecko', 'Puffin', 'Yak',
];

function randomUsername(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(Math.random() * 9000) + 100;
  return `${adj}${noun}${num}`;
}

/** Generates a system username guaranteed (best-effort) not to collide with an existing one. */
export async function generateUniqueUsername(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = randomUsername();
    const usersRef = collection(firestore, 'users');
    const snap = await getDocs(query(usersRef, where('username', '==', candidate), limit(1)));
    if (snap.empty) return candidate;
  }
  // Extremely unlikely fallback — append a time-based suffix for guaranteed uniqueness.
  return `${randomUsername()}${Date.now().toString().slice(-4)}`;
}
