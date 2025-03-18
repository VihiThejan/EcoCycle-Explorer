import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue } from 'firebase/database';

const firebaseConfig = {
    apiKey: "AIzaSyC7K5BpnsFZjp5ZmdksnPPkafWz9AU_icY",
    authDomain: "esp32-heath.firebaseapp.com",
    databaseURL: "https://esp32-heath-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "esp32-heath",
    storageBucket: "esp32-heath.firebasestorage.app",
    messagingSenderId: "450301936014",
    appId: "1:450301936014:web:bf69f78ed1ccfab7c7e4df"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);








