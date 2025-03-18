// Models/CyclingRouteModel.js
import mongoose from 'mongoose';

const cyclingRouteSchema = new mongoose.Schema({
  routeName: String,
  terrainType: String,
  mainCitiesCovered: String,
  totalDistance: Number,
  routeDescription: String,
}, { versionKey: false });

export default mongoose.model('CyclingRoute', cyclingRouteSchema, 'cycling_routes');