import Feedback from '../Models/FeedbackModel.js';

export const submitFeedback = async (req, res) => {
  try {
    const { routeName, feedbackText, rating, source, routeId } = req.body;

    // Basic Validation
    if (!routeName || !feedbackText || !source) {
      return res.status(400).json({
        success: false,
        message: "routeName, feedbackText, and source are required.",
      });
    }

    if (!['rule-based', 'ml-based'].includes(source)) {
      return res.status(400).json({
        success: false,
        message: "Invalid source. Must be 'rule-based' or 'ml-based'.",
      });
    }

    if (rating !== undefined) {
      const ratingNum = Number(rating);
      if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        return res.status(400).json({
          success: false,
          message: "Invalid rating. Must be a number between 1 and 5.",
        });
      }
    }

    // Create a new Feedback document
    const newFeedback = new Feedback({
      routeName,
      feedbackText,
      rating,
      source,
      routeId, // This can be undefined if not provided, which is fine as it's optional
    });

    // Save the document
    const savedFeedback = await newFeedback.save();

    // Handle success
    return res.status(201).json({
      success: true,
      message: "Feedback submitted successfully!",
      data: savedFeedback,
    });

  } catch (error) {
    // Handle errors
    console.error("Error submitting feedback:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit feedback.",
      error: error.message,
    });
  }
};

// Export any additional functions you might need
export const getFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: feedback
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve feedback",
      error: error.message
    });
  }
};