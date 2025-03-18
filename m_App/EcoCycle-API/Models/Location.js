import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  images: [{ type: String }]
});

export default mongoose.model('Location', locationSchema, 'locations');