import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-app.js";
import { getAuth }        from "https://www.gstatic.com/firebasejs/12.12.0/firebase-auth.js";
import { getFirestore, enableIndexedDbPersistence }
  from "https://www.gstatic.com/firebasejs/12.12.0/firebase-firestore.js";
import { getAnalytics }   from "https://www.gstatic.com/firebasejs/12.12.0/firebase-analytics.js";

const firebaseConfig = {
  apiKey:            "AIzaSyAIpgdA933hv6z_plQbVQF4Ix1rolf0sUg",
  authDomain:        "pennywise-cb76d.firebaseapp.com",
  projectId:         "pennywise-cb76d",
  storageBucket:     "pennywise-cb76d.firebasestorage.app",
  messagingSenderId: "775741430453",
  appId:             "1:775741430453:web:8aee938e4c18e1cb407cfc",
  measurementId:     "G-4YJNTFHD4F",
};

const app = initializeApp(firebaseConfig);

export const auth      = getAuth(app);
export const db        = getFirestore(app);
export const analytics = getAnalytics(app);

// Enable offline persistence (IndexedDB)
enableIndexedDbPersistence(db).catch(() => {});
