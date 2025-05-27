import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema({
  routeId: {
    type: String,
    required: false, // Optional as it might not always be available
  },
  routeName: {
    type: String,
    required: true,
  },
  feedbackText: {
    type: String,
    required: true,
  },
  rating: {
    type: Number,
    required: false, // Optional
    min: 1,
    max: 5,
  },
  source: {
    type: String,
    required: true,
    enum: ['rule-based', 'ml-based'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Feedback = mongoose.model('Feedback', feedbackSchema);

export default Feedback;