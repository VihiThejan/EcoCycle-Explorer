import fs from 'fs';
import dotenv from 'dotenv';
import admin from 'firebase-admin'

dotenv.config();

import UserModel from "../Models/UserModel.js";

const serviceAccount = JSON.parse(fs.readFileSync('./esp32-heath-firebase-adminsdk-fbsvc-83c7a2df9f.json', 'utf8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: process.env.FIREBASE_DATABASE_URL, 
});

const firebaseDb = admin.database();

export const getBpmDataInFirebase = async(req,res) => {
    const { days= 7 } = req.query;

    const user = await UserModel.findById(req.user.id);
    if(!user){
        return res.status(404).send({ message: 'User Not Found'});
    }
    
    try{
        const ref = firebaseDb.ref(`/users/${user.userID}`); 
        ref.once('value', (snapshot) => {  
            const data = snapshot.val();
            if (!data) {
                return res.status(404).json({ message: 'No BPM data found' });
            }       

            const currentTime = Math.floor(Date.now() / 1000); 
            const cutoffTime = currentTime - days * 24 * 60 * 60; 

            const filteredReadings = Object.values(data.heartRateReadings).filter(reading => {
                return parseInt(reading.timestamp) >= cutoffTime;
            });
            return res.status(200).json(filteredReadings);

        });

    }catch(error){
        return res.status(500).send({ message: error.message });
    }
}

export const getBpmDataInFirebase2 = async(req,res) => {
    const { days= 7, userId } = req.query;

    try{
        const ref = firebaseDb.ref(`/users/${userId}`); 
        ref.once('value', (snapshot) => {  
            const data = snapshot.val();
            if (!data) {
                return res.status(404).json({ message: 'No BPM data found' });
            }       

            const currentTime = Math.floor(Date.now() / 1000); 
            const cutoffTime = currentTime - days * 24 * 60 * 60; 

            const filteredReadings = Object.values(data.heartRateReadings).filter(reading => {
                return parseInt(reading.timestamp) >= cutoffTime;
            });
            return res.status(200).json(filteredReadings);

        });

    }catch(error){
        return res.status(500).send({ message: error.message });
    }
}