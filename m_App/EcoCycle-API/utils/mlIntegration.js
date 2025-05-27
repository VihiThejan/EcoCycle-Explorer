import cron from 'node-cron';
import SegmentModel from '../Models/SegmentModel.js';
import mlService from '../services/mlService.js';

class MLIntegration {
  constructor() {
    this.isRunning = false;
    this.batchSize = 10;
    this.processingInterval = null;
  }

  /**
   * Start periodic processing of unpredicted segments
   */
  startPeriodicProcessing() {
    if (this.isRunning) {
      console.log('🤖 ML processing already running');
      return;
    }

    console.log('🤖 Starting ML periodic processing...');
    
    // Process every 2 minutes for faster processing
    this.processingInterval = cron.schedule('*/2 * * * *', async () => {
      await this.processUnpredictedSegments();
    });

    this.isRunning = true;
  }

  /**
   * Stop periodic processing
   */
  stopPeriodicProcessing() {
    if (this.processingInterval) {
      this.processingInterval.destroy();
      this.processingInterval = null;
    }
    this.isRunning = false;
    console.log('🤖 ML periodic processing stopped');
  }

  /**
   * Process unpredicted segments in batches
   */
  async processUnpredictedSegments() {
    try {
      console.log('🔄 Processing unpredicted segments...');

      const segments = await SegmentModel.find({
        predicted_label: null,
        features: { $exists: true, $ne: null }
      })
      .limit(this.batchSize)
      .sort({ createdAt: -1 });

      if (segments.length === 0) {
        console.log('✅ No unpredicted segments found');
        return;
      }

      console.log(`📊 Processing ${segments.length} segments...`);

      const results = await Promise.allSettled(
        segments.map(segment => this.processSingleSegment(segment))
      );

      const successful = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;

      console.log(`✅ Processed segments: ${successful} successful, ${failed} failed`);

      // Log failed predictions for debugging
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          console.error(`❌ Failed to process segment ${segments[index]._id}:`, result.reason);
        }
      });

    } catch (error) {
      console.error('❌ Error in batch processing:', error);
    }
  }

  /**
   * Process a single segment prediction
   */
  async processSingleSegment(segment) {
    try {
      console.log(`🔮 Processing segment ${segment._id} for ML prediction`);
      
      const prediction = await mlService.predictRoadCondition(segment);
      
      await SegmentModel.findByIdAndUpdate(segment._id, {
        predicted_label: prediction.predicted_label,
        model_confidence: prediction.model_confidence
      });

      console.log(`🎯 Successfully processed segment ${segment._id}: ${prediction.predicted_label} (${prediction.model_confidence})`);
      
      return prediction;
    } catch (error) {
      throw new Error(`Failed to process segment ${segment._id}: ${error.message}`);
    }
  }

  /**
   * Get processing statistics
   */
  async getProcessingStats() {
    try {
      const total = await SegmentModel.countDocuments({});
      const predicted = await SegmentModel.countDocuments({
        predicted_label: { $ne: null }
      });
      const unpredicted = await SegmentModel.countDocuments({
        predicted_label: null,
        features: { $exists: true, $ne: null }
      });

      return {
        total_segments: total,
        predicted_segments: predicted,
        unpredicted_segments: unpredicted,
        prediction_coverage: total > 0 ? ((predicted / total) * 100).toFixed(2) : 0,
        is_processing: this.isRunning
      };
    } catch (error) {
      console.error('Error getting processing stats:', error);
      throw error;
    }
  }

  /**
   * Manual trigger for processing
   */
  async triggerManualProcessing(limit = 50) {
    console.log(`🔄 Manual processing triggered for ${limit} segments...`);
    
    const segments = await SegmentModel.find({
      predicted_label: null,
      features: { $exists: true, $ne: null }
    })
    .limit(limit)
    .sort({ createdAt: -1 });

    if (segments.length === 0) {
      return { message: 'No unpredicted segments found', processed: 0 };
    }

    const results = await Promise.allSettled(
      segments.map(segment => this.processSingleSegment(segment))
    );

    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    return {
      message: 'Manual processing completed',
      total_segments: segments.length,
      successful,
      failed
    };
  }
}

export default new MLIntegration();