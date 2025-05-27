import mongoose from 'mongoose';

const carbonFootprintSchema = new mongoose.Schema(
  {
    userId: { 
      type: String, 
      required: true,
      ref: 'users'
    },
    routeId: { 
      type: String, 
      default: null 
    },
    tripDetails: {
      startLocation: {
        latitude: { type: Number, required: true },
        longitude: { type: Number, required: true },
        address: { type: String, default: null }
      },
      endLocation: {
        latitude: { type: Number, required: true },
        longitude: { type: Number, required: true },
        address: { type: String, default: null }
      },
      distance: { 
        type: Number, 
        required: true,
        min: 0 // Distance in kilometers
      },
      duration: { 
        type: Number, 
        required: true,
        min: 0 // Duration in minutes
      },
      date: { 
        type: Date, 
        default: Date.now 
      }
    },
    transportModes: {
      cycling: {
        distance: { type: Number, default: 0 },
        carbonSaved: { type: Number, default: 0 },
        caloriesBurned: { type: Number, default: 0 }
      },
      walking: {
        distance: { type: Number, default: 0 },
        carbonSaved: { type: Number, default: 0 },
        caloriesBurned: { type: Number, default: 0 }
      },
      publicTransport: {
        distance: { type: Number, default: 0 },
        carbonEmitted: { type: Number, default: 0 },
        cost: { type: Number, default: 0 }
      },
      car: {
        distance: { type: Number, default: 0 },
        carbonEmitted: { type: Number, default: 0 },
        fuelCost: { type: Number, default: 0 }
      },
      motorcycle: {
        distance: { type: Number, default: 0 },
        carbonEmitted: { type: Number, default: 0 },
        fuelCost: { type: Number, default: 0 }
      }
    },
    carbonMetrics: {
      totalCarbonSaved: { 
        type: Number, 
        default: 0 // kg CO2 saved by choosing eco-friendly transport
      },
      totalCarbonEmitted: { 
        type: Number, 
        default: 0 // kg CO2 emitted if using motorized transport
      },
      carbonFootprintReduction: { 
        type: Number, 
        default: 0 // Percentage reduction compared to car travel
      },
      ecoScore: { 
        type: Number, 
        default: 0,
        min: 0,
        max: 100 // Environmental score (0-100)
      }
    },
    healthMetrics: {
      totalCaloriesBurned: { type: Number, default: 0 },
      activeTime: { type: Number, default: 0 }, // Minutes of active transport
      healthScore: { type: Number, default: 0, min: 0, max: 100 }
    },
    economicMetrics: {
      moneySaved: { type: Number, default: 0 }, // Money saved compared to car/public transport
      fuelSaved: { type: Number, default: 0 } // Liters of fuel saved
    },
    achievements: [{
      type: { 
        type: String,
        enum: ['distance', 'carbon_saved', 'calories_burned', 'eco_warrior', 'consistent_cyclist']
      },
      value: { type: Number },
      earnedAt: { type: Date, default: Date.now },
      description: { type: String }
    }],
    weatherConditions: {
      temperature: { type: Number, default: null },
      humidity: { type: Number, default: null },
      windSpeed: { type: Number, default: null },
      condition: { type: String, default: null }
    },
    tripType: {
      type: String,
      enum: ['commute', 'leisure', 'exercise', 'errands', 'tourism', 'other'],
      default: 'leisure'
    },
    isCompleted: { 
      type: Boolean, 
      default: false 
    },
    notes: { 
      type: String, 
      default: null 
    }
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Indexes for better query performance
carbonFootprintSchema.index({ userId: 1, 'tripDetails.date': -1 });
carbonFootprintSchema.index({ 'carbonMetrics.totalCarbonSaved': -1 });
carbonFootprintSchema.index({ isCompleted: 1 });

// Virtual for total distance across all transport modes
carbonFootprintSchema.virtual('totalDistance').get(function() {
  return this.transportModes.cycling.distance + 
         this.transportModes.walking.distance + 
         this.transportModes.publicTransport.distance + 
         this.transportModes.car.distance + 
         this.transportModes.motorcycle.distance;
});

// Method to calculate carbon footprint
carbonFootprintSchema.methods.calculateCarbonFootprint = function() {
  // Carbon emission factors (kg CO2 per km)
  const emissionFactors = {
    car: 0.21,        // Average car
    motorcycle: 0.14,  // Average motorcycle
    bus: 0.089,       // Public bus per passenger
    train: 0.041,     // Electric train per passenger
    cycling: 0,       // Zero emissions
    walking: 0        // Zero emissions
  };

  // Calculate emissions for each transport mode
  const carEmissions = this.transportModes.car.distance * emissionFactors.car;
  const motorcycleEmissions = this.transportModes.motorcycle.distance * emissionFactors.motorcycle;
  const publicTransportEmissions = this.transportModes.publicTransport.distance * emissionFactors.bus;
  
  // Calculate what emissions would have been if using a car for the entire trip
  const totalDistance = this.totalDistance;
  const wouldBeCarEmissions = totalDistance * emissionFactors.car;
  
  // Calculate actual emissions
  const actualEmissions = carEmissions + motorcycleEmissions + publicTransportEmissions;
  
  // Calculate carbon saved
  const carbonSaved = wouldBeCarEmissions - actualEmissions;
  
  // Update the document
  this.carbonMetrics.totalCarbonEmitted = actualEmissions;
  this.carbonMetrics.totalCarbonSaved = Math.max(0, carbonSaved);
  this.carbonMetrics.carbonFootprintReduction = wouldBeCarEmissions > 0 ? 
    (carbonSaved / wouldBeCarEmissions) * 100 : 0;
  
  // Calculate eco score (0-100)
  this.carbonMetrics.ecoScore = Math.min(100, 
    (this.transportModes.cycling.distance + this.transportModes.walking.distance) / totalDistance * 100
  );
  
  return this;
};

// Method to calculate calories burned
carbonFootprintSchema.methods.calculateCalories = function() {
  // Average calories burned per km (for 70kg person)
  const caloriesPerKm = {
    cycling: 32,      // Moderate cycling
    walking: 50       // Brisk walking
  };
  
  const cyclingCalories = this.transportModes.cycling.distance * caloriesPerKm.cycling;
  const walkingCalories = this.transportModes.walking.distance * caloriesPerKm.walking;
  
  this.transportModes.cycling.caloriesBurned = cyclingCalories;
  this.transportModes.walking.caloriesBurned = walkingCalories;
  this.healthMetrics.totalCaloriesBurned = cyclingCalories + walkingCalories;
  
  return this;
};

// Method to calculate money saved
carbonFootprintSchema.methods.calculateMoneySaved = function() {
  // Average costs in Sri Lanka (LKR per km)
  const costs = {
    car: 25,          // Fuel + maintenance
    motorcycle: 15,   // Fuel + maintenance
    bus: 8,          // Public transport
    petrol: 320      // LKR per liter
  };
  
  const totalDistance = this.totalDistance;
  const ecoDistance = this.transportModes.cycling.distance + this.transportModes.walking.distance;
  const savedDistance = ecoDistance;
  
  // Calculate money saved compared to car travel
  const moneySavedFromCar = savedDistance * costs.car;
  
  // Calculate fuel saved (assuming 12km/liter average)
  const fuelSaved = savedDistance / 12;
  
  this.economicMetrics.moneySaved = moneySavedFromCar;
  this.economicMetrics.fuelSaved = fuelSaved;
  
  return this;
};

// Pre-save middleware to calculate metrics
carbonFootprintSchema.pre('save', function(next) {
  this.calculateCarbonFootprint();
  this.calculateCalories();
  this.calculateMoneySaved();
  next();
});

export default mongoose.model('CarbonFootprint', carbonFootprintSchema);