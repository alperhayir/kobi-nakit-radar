import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAmm9PbqzphGQx2Kv1HNkw5Vu_YFG3BwgM",
  authDomain: "kobi-nakit-radar-ai.firebaseapp.com",
  projectId: "kobi-nakit-radar-ai",
  storageBucket: "kobi-nakit-radar-ai.firebasestorage.app",
  messagingSenderId: "175427109256",
  appId: "1:175427109256:web:cd31e7297b93f3e390fa3d",
  measurementId: "G-VJ5616V8CW"
};

// Firebase'i başlat
const app = initializeApp(firebaseConfig);

// Diğer dosyalarda kullanabilmek için Auth ve DB'yi dışarı aktar
export const auth = getAuth(app);
export const db = getFirestore(app);