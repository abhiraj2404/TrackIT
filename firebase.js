import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp } from "firebase/app";
import { getReactNativePersistence, initializeAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyCRohkh_8-sGOPdbVoy8wB-176rQ9mUwYA",
    authDomain: "trackit-9bacc.firebaseapp.com",
    projectId: "trackit-9bacc",
    storageBucket: "trackit-9bacc.firebasestorage.app",
    messagingSenderId: "873205075228",
    appId: "1:873205075228:web:41be7c9917bdb64b5dfed9",
    measurementId: "G-QJ1W6MSVB6"
};
let auth;
const app = initializeApp(firebaseConfig);
if (Platform.OS == "web") {
    auth = initializeAuth(app);
} else {
    auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage)
    });
}

const db = getFirestore(app);

export { app, auth, db };
