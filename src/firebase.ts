import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyD8MnHGwDX3vmsQCKzNBF7KXwlTNzs4k14",
  authDomain: "aero-daf13.firebaseapp.com",
  projectId: "aero-daf13",
  storageBucket: "aero-daf13.firebasestorage.app",
  messagingSenderId: "32602040724",
  appId: "1:32602040724:web:386dcdec27c22786bdc781",
  measurementId: "G-VD6RYLDNRS"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

export { app, analytics };
