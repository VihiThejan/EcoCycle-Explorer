import mongoose from 'mongoose';

const attractionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    
    // Add GeoJSON location field for geospatial queries
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true
      }
    },
    
    category: { 
      type: String, 
      enum: ['Religious', 'Historical', 'Nature', 'Cultural', 'Adventure', 'Beach', 'Mountain'], 
      required: true 
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    images: [{ type: String }], // Cloudinary URLs
    openingHours: { type: String },
    entryFee: { type: String },
    contactInfo: {
      phone: { type: String },
      email: { type: String },
      website: { type: String }
    },
    address: { type: String },
    facilities: [{ type: String }], // ['Parking', 'Restaurant', 'Guide', 'Restrooms']
    bestTimeToVisit: { type: String },
    
    // Admin controls
    isPublished: { type: Boolean, default: false },
    showInFeaturedRoutes: { type: Boolean, default: false },
    showInTrendingRoutes: { type: Boolean, default: false },
    
    // SEO and additional info
    tags: [{ type: String }],
    visitCount: { type: Number, default: 0 },
    
    // Admin info
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'staff' },
    lastModifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'staff' },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Create 2dsphere index for geospatial queries
attractionSchema.index({ location: '2dsphere' });

// Pre-save middleware to automatically set location field from lat/lng
attractionSchema.pre('save', function(next) {
  if (this.latitude !== undefined && this.longitude !== undefined) {
    this.location = {
      type: 'Point',
      coordinates: [this.longitude, this.latitude] // [lng, lat] order for GeoJSON
    };
  }
  next();
});

export default mongoose.model('attractions', attractionSchema);