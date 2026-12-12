import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAV3xoQHCf8cEI2KXDTrGh09ileE4dLIT4",
  authDomain: "planar-domain-0n50x.firebaseapp.com",
  projectId: "planar-domain-0n50x",
  storageBucket: "planar-domain-0n50x.firebasestorage.app",
  messagingSenderId: "143677430786",
  appId: "1:143677430786:web:35da7ad9b7c2194d5e1b1b"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

export default app;
