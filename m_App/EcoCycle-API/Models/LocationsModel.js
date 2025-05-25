import mongoose from 'mongoose';

const LocationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  type: { type: String, default: 'attraction' },
  category: { type: String, default: 'unknown' },
  rating: { type: Number, default: 0.0 },
  description: { type: String, default: 'No description' },
  image_urls: { type: [String], default: [] },  // New field for image URLs
  source: { type: String, default: 'database' },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('Location', LocationSchema);