import mongoose from 'mongoose';

const attractionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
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

// Index for geospatial queries
attractionSchema.index({ latitude: 1, longitude: 1 });

export default mongoose.model('attractions', attractionSchema);