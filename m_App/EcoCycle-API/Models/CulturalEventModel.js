// Models/CulturalEventModel.js
import mongoose from 'mongoose';

const culturalEventSchema = new mongoose.Schema({
  eventName: String,
  month: String,
  city: String,
});

export default mongoose.model('CulturalEvent', culturalEventSchema, 'cultural_events');