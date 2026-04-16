import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase configuration provided by user
const firebaseConfig = {
	apiKey: "AIzaSyAAgyrKgqE2T7ZYOXwc0lCPM94S8VI6p20",
	authDomain: "awan-1fa95.firebaseapp.com",
	projectId: "awan-1fa95",
	storageBucket: "awan-1fa95.firebasestorage.app",
	messagingSenderId: "598809141521",
	appId: "1:598809141521:web:c9f626790ccba7b355acb0"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
