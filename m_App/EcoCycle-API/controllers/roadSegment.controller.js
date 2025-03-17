import expressAsyncHandler from 'express-async-handler';
import RoadSegment from '../Models/RoadSegmentModel.js';
import RoadPoint from '../Models/RoadPointModel.js';

// Helper function to generate a segment ID based on coordinates
const generateSegmentId = (startLat, startLng, endLat, endLng) => {
  return `SEG-${startLat.toFixed(4)}-${startLng.toFixed(4)}-${endLat.toFixed(4)}-${endLng.toFixed(4)}`;
};

// Helper function to find or create a road segment
const findOrCreateSegment = async (startLocation, endLocation) => {
  const segmentId = generateSegmentId(
    startLocation.latitude,
    startLocation.longitude,
    endLocation.latitude,
    endLocation.longitude
  );

  let segment = await RoadSegment.findOne({ segment_id: segmentId });

  if (!segment) {
    segment = new RoadSegment({
      segment_id: segmentId,
      start_location: startLocation,
      end_location: endLocation,
      road_condition: 'Smooth Road',
      condition_percentages: {
        Smooth: 100,
        Rough: 0,
        Bumpy: 0
      },
      cyclist_reports: []
    });
    await segment.save();
  }

  return segment;
};

// Helper function to find the nearest road point or create a new one
const findOrCreateRoadPoint = async (latitude, longitude) => {
  // Look for existing points within 5 meters
  const existingPoint = await RoadPoint.findOne({
    'gps_coordinate': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: 5 // 5 meters
      }
    }
  });

  if (existingPoint) {
    return existingPoint;
  }

  // Create a new point if none exists
  const newPoint = new RoadPoint({
    gps_coordinate: {
      latitude,
      longitude
    },
    dominant_label: 'Smooth Asphalt' // Default
  });

  await newPoint.save();
  return newPoint;
};

// Helper function to get a random road condition (until ML model is ready)
const getRandomRoadCondition = () => {
  const conditions = [
    'Smooth Asphalt',
    'Slightly Rough Asphalt',
    'Gravel Road',
    'Rough Gravel & Cobblestone',
    'Potholes Road',
    'Bump Road',
    'Hazardous Roads (Severe)'
  ];
  
  return conditions[Math.floor(Math.random() * conditions.length)];
};

// Report road condition for a segment (legacy method)
export const reportRoadCondition = expressAsyncHandler(async (req, res) => {
  const { 
    userId, 
    startLocation, 
    endLocation, 
    condition, 
    accelerometerData 
  } = req.body;

  try {
    // Find or create the road segment
    const segment = await findOrCreateSegment(startLocation, endLocation);

    // Add the new report
    segment.cyclist_reports.push({
      cyclist_id: userId,
      reported_condition: condition,
      accelerometer_data: accelerometerData,
      timestamp: new Date()
    });

    // Keep only the most recent 10 reports
    if (segment.cyclist_reports.length > 10) {
      segment.cyclist_reports = segment.cyclist_reports.slice(-10);
    }

    // Recalculate condition percentages
    const totalReports = segment.cyclist_reports.length;
    const conditionCounts = {
      Smooth: 0,
      Rough: 0,
      Bumpy: 0
    };

    segment.cyclist_reports.forEach(report => {
      conditionCounts[report.reported_condition]++;
    });

    segment.condition_percentages = {
      Smooth: (conditionCounts.Smooth / totalReports) * 100,
      Rough: (conditionCounts.Rough / totalReports) * 100,
      Bumpy: (conditionCounts.Bumpy / totalReports) * 100
    };

    // Determine the dominant road condition
    let maxCondition = 'Smooth';
    let maxPercentage = segment.condition_percentages.Smooth;

    if (segment.condition_percentages.Rough > maxPercentage) {
      maxCondition = 'Rough';
      maxPercentage = segment.condition_percentages.Rough;
    }

    if (segment.condition_percentages.Bumpy > maxPercentage) {
      maxCondition = 'Bumpy';
      maxPercentage = segment.condition_percentages.Bumpy;
    }

    segment.road_condition = `${maxCondition} Road`;
    segment.updated_at = new Date();

    await segment.save();

    res.status(200).json({
      message: 'Road condition reported successfully',
      segment: segment
    });
  } catch (error) {
    console.error('Error reporting road condition:', error);
    res.status(500).json({ message: 'Failed to report road condition' });
  }
});

// Report road condition for a specific GPS point
// Update the reportPointCondition function to better handle sensor data
export const reportPointCondition = expressAsyncHandler(async (req, res) => {
  const { 
    userId, 
    latitude,
    longitude,
    accelerometerData,
    gyroscopeData,
    timestamp
  } = req.body;

  try {
    // Find or create the road point
    const point = await findOrCreateRoadPoint(latitude, longitude);
    
    // Calculate magnitudes for better condition detection
    const accelMagnitude = Math.sqrt(
      Math.pow(accelerometerData.x, 2) + 
      Math.pow(accelerometerData.y, 2) + 
      Math.pow(accelerometerData.z, 2)
    );
    
    const gyroMagnitude = gyroscopeData ? Math.sqrt(
      Math.pow(gyroscopeData.x, 2) + 
      Math.pow(gyroscopeData.y, 2) + 
      Math.pow(gyroscopeData.z, 2)
    ) : 0;
    
    // Determine road condition based on sensor data
    let roadCondition;
    
    if (accelMagnitude < 1.0 && gyroMagnitude < 0.3) {
      roadCondition = 'Smooth Asphalt';
    } else if (accelMagnitude < 1.5 && gyroMagnitude < 0.5) {
      roadCondition = 'Slightly Rough Asphalt';
    } else if (accelMagnitude < 2.0 && gyroMagnitude < 0.8) {
      roadCondition = 'Gravel Road';
    } else if (accelMagnitude < 2.5 && gyroMagnitude < 1.0) {
      roadCondition = 'Rough Gravel & Cobblestone';
    } else if (accelMagnitude < 3.0 || gyroMagnitude < 1.5) {
      roadCondition = 'Potholes Road';
    } else if (accelMagnitude < 4.0 || gyroMagnitude < 2.0) {
      roadCondition = 'Bump Road';
    } else {
      roadCondition = 'Hazardous Roads (Severe)';
    }
    
    // Update the count for this condition
    const conditionField = roadCondition.replace(/\s+/g, '_').replace(/[&()]/g, '');
    point[conditionField] += 1;
    
    // Recalculate the dominant label
    const conditions = [
      'Smooth_Asphalt',
      'Slightly_Rough_Asphalt',
      'Gravel_Road',
      'Rough_Gravel_Cobblestone',
      'Potholes_Road',
      'Bump_Road',
      'Hazardous_Roads_Severe'
    ];
    
    let maxCount = 0;
    let dominantLabel = 'Smooth Asphalt';
    
    conditions.forEach(condition => {
      if (point[condition] > maxCount) {
        maxCount = point[condition];
        dominantLabel = condition.replace(/_/g, ' ').replace('Cobblestone', '& Cobblestone').replace('Severe', '(Severe)');
      }
    });
    
    point.dominant_label = dominantLabel;
    point.updated_at = new Date();
    
    await point.save();
    
    res.status(200).json({
      message: 'Road point condition reported successfully',
      point: point
    });
  } catch (error) {
    console.error('Error reporting road point condition:', error);
    res.status(500).json({ message: 'Failed to report road point condition' });
  }
});


// Get road segments along a route (legacy method)
export const getRoadSegmentsAlongRoute = expressAsyncHandler(async (req, res) => {
  const { route } = req.body; // Array of coordinates representing the route

  try {
    // For each pair of coordinates in the route, find the corresponding segment
    const segments = [];
    
    for (let i = 0; i < route.length - 1; i++) {
      const startLocation = {
        latitude: route[i].latitude,
        longitude: route[i].longitude
      };
      
      const endLocation = {
        latitude: route[i + 1].latitude,
        longitude: route[i + 1].longitude
      };
      
      const segmentId = generateSegmentId(
        startLocation.latitude,
        startLocation.longitude,
        endLocation.latitude,
        endLocation.longitude
      );
      
      const segment = await RoadSegment.findOne({ segment_id: segmentId });
      
      if (segment) {
        segments.push(segment);
      }
    }
    
    // Calculate the percentage of hazardous segments
    const totalSegments = segments.length;
    const hazardousSegments = segments.filter(
      segment => segment.road_condition === 'Rough Road' || segment.road_condition === 'Bumpy Road'
    ).length;
    
    const hazardousPercentage = totalSegments > 0 
      ? (hazardousSegments / totalSegments) * 100 
      : 0;
    
    const isDangerous = hazardousPercentage > 80;
    
    res.status(200).json({
      segments: segments,
      routeStats: {
        totalSegments,
        hazardousSegments,
        hazardousPercentage,
        isDangerous
      }
    });
  } catch (error) {
    console.error('Error getting road segments:', error);
    res.status(500).json({ message: 'Failed to get road segments' });
  }
});

// Get nearby road conditions (legacy method)
export const getNearbyRoadConditions = expressAsyncHandler(async (req, res) => {
  const { latitude, longitude, radius = 1000 } = req.query; // radius in meters
  
  try {
    const nearbySegments = await RoadSegment.find({
      'start_location': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: radius
        }
      }
    }).limit(50);
    
    res.status(200).json({
      segments: nearbySegments
    });
  } catch (error) {
    console.error('Error getting nearby road conditions:', error);
    res.status(500).json({ message: 'Failed to get nearby road conditions' });
  }
});

// Get nearby road point conditions
export const getNearbyPointConditions = expressAsyncHandler(async (req, res) => {
  const { latitude, longitude, radius = 100 } = req.query; // radius in meters
  
  try {
    const nearbyPoints = await RoadPoint.find({
      'gps_coordinate': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: radius
        }
      }
    }).limit(100); // Increased limit to get more points
    
    // Count points by condition category
    const conditionCounts = {
      'Smooth Asphalt': 0,
      'Slightly Rough Asphalt': 0,
      'Gravel Road': 0,
      'Rough Gravel & Cobblestone': 0,
      'Potholes Road': 0,
      'Bump Road': 0,
      'Hazardous Roads (Severe)': 0
    };
    
    // Group conditions by severity
    const severityGroups = {
      low: ['Smooth Asphalt', 'Slightly Rough Asphalt'],
      medium: ['Gravel Road', 'Rough Gravel & Cobblestone'],
      high: ['Potholes Road', 'Bump Road', 'Hazardous Roads (Severe)']
    };
    
    // Count points by condition
    nearbyPoints.forEach(point => {
      if (conditionCounts.hasOwnProperty(point.dominant_label)) {
        conditionCounts[point.dominant_label]++;
      }
    });
    
    // Calculate percentages by severity group
    const totalPoints = nearbyPoints.length;
    const severityPercentages = {
      low: 0,
      medium: 0,
      high: 0
    };
    
    if (totalPoints > 0) {
      // Calculate percentage for each severity group
      Object.keys(severityGroups).forEach(severity => {
        const count = severityGroups[severity].reduce((sum, condition) => 
          sum + conditionCounts[condition], 0);
        severityPercentages[severity] = (count / totalPoints) * 100;
      });
    }
    
    // Determine the dominant condition based on highest percentage
    let dominantCondition = 'Smooth Asphalt';
    let maxCount = 0;
    
    Object.keys(conditionCounts).forEach(condition => {
      if (conditionCounts[condition] > maxCount) {
        maxCount = conditionCounts[condition];
        dominantCondition = condition;
      }
    });
    
    // Generate appropriate warning based on severity percentages
    let warning = null;
    let warningLevel = 'none';
    
    if (severityPercentages.high > 80) {
      warning = `⚠️ DANGER! The next ${radius}m has ${dominantCondition}. Significantly reduce speed.`;
      warningLevel = 'severe';
    } else if (severityPercentages.high > 50) {
      warning = `⚠️ Warning! The next ${radius}m has bumpy road conditions. Reduce speed.`;
      warningLevel = 'high';
    } else if (severityPercentages.high > 30 || severityPercentages.medium > 50) {
      warning = `⚠️ Caution! The next ${radius}m has moderately bumpy road conditions.`;
      warningLevel = 'medium';
    } else if (severityPercentages.medium > 30) {
      warning = `ℹ️ Note: The next ${radius}m has slightly uneven road surface.`;
      warningLevel = 'low';
    }
    
    res.status(200).json({
      points: nearbyPoints,
      conditionCounts,
      severityPercentages,
      dominantCondition,
      warningLevel,
      warning,
      totalPoints
    });
  } catch (error) {
    console.error('Error getting nearby road point conditions:', error);
    res.status(500).json({ message: 'Failed to get nearby road point conditions' });
  }
});

// Get road point conditions along a route
export const getRoutePointConditions = expressAsyncHandler(async (req, res) => {
  const { route } = req.body; // Array of coordinates representing the route
  
  try {
    const points = [];
    const hazardousLabels = ['Potholes Road', 'Bump Road', 'Hazardous Roads (Severe)'];
    
    // For each coordinate in the route, find the nearest road point
    for (const coordinate of route) {
      const nearestPoint = await RoadPoint.findOne({
        'gps_coordinate': {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [coordinate.longitude, coordinate.latitude]
            },
            $maxDistance: 10 // 10 meters
          }
        }
      });
      
      if (nearestPoint) {
        points.push(nearestPoint);
      }
    }
    
        // Count points by condition category
        const conditionCounts = {
            'Smooth Asphalt': 0,
            'Slightly Rough Asphalt': 0,
            'Gravel Road': 0,
            'Rough Gravel & Cobblestone': 0,
            'Potholes Road': 0,
            'Bump Road': 0,
            'Hazardous Roads (Severe)': 0
          };
          
          // Group conditions by severity
          const severityGroups = {
            low: ['Smooth Asphalt', 'Slightly Rough Asphalt'],
            medium: ['Gravel Road', 'Rough Gravel & Cobblestone'],
            high: ['Potholes Road', 'Bump Road', 'Hazardous Roads (Severe)']
          };
          
          // Count points by condition
          points.forEach(point => {
            if (conditionCounts.hasOwnProperty(point.dominant_label)) {
              conditionCounts[point.dominant_label]++;
            }
          });
          
          // Calculate the percentage of hazardous points
          const totalPoints = points.length;
          const hazardousPoints = points.filter(
            point => hazardousLabels.includes(point.dominant_label)
          ).length;
          
          // Calculate percentages by severity group
          const severityPercentages = {
            low: 0,
            medium: 0,
            high: 0
          };
          
          if (totalPoints > 0) {
            // Calculate percentage for each severity group
            Object.keys(severityGroups).forEach(severity => {
              const count = severityGroups[severity].reduce((sum, condition) => 
                sum + conditionCounts[condition], 0);
              severityPercentages[severity] = (count / totalPoints) * 100;
            });
          }
          
          const hazardousPercentage = totalPoints > 0 
            ? (hazardousPoints / totalPoints) * 100 
            : 0;
          
          // Determine if route is dangerous based on percentage thresholds
          let isDangerous = false;
          let warningLevel = 'none';
          let warningMessage = null;
          
          if (severityPercentages.high > 80) {
            isDangerous = true;
            warningLevel = 'severe';
            warningMessage = '🚨 DANGER! This route is extremely hazardous for cycling. Consider an alternative path.';
          } else if (severityPercentages.high > 50) {
            isDangerous = true;
            warningLevel = 'high';
            warningMessage = '⚠️ Warning! This route contains many hazardous sections. Proceed with caution.';
          } else if (severityPercentages.high > 30 || severityPercentages.medium > 50) {
            isDangerous = true;
            warningLevel = 'medium';
            warningMessage = '⚠️ Caution! This route has some bumpy sections that may require careful navigation.';
          } else if (severityPercentages.medium > 30) {
            warningLevel = 'low';
            warningMessage = 'ℹ️ Note: This route has some uneven surfaces but is generally safe for cycling.';
          }
          
          res.status(200).json({
            points: points,
            conditionCounts,
            severityPercentages,
            routeStats: {
              totalPoints,
              hazardousPoints,
              hazardousPercentage,
              isDangerous,
              warningLevel
            },
            warning: warningMessage
          });
        } catch (error) {
          console.error('Error getting road points along route:', error);
          res.status(500).json({ message: 'Failed to get road points along route' });
        }
      });
      
      // Get road condition statistics for a specific area
      export const getAreaRoadConditionStats = expressAsyncHandler(async (req, res) => {
        const { centerLat, centerLng, radius = 500 } = req.query; // radius in meters
        
        try {
          const areaPoints = await RoadPoint.find({
            'gps_coordinate': {
              $near: {
                $geometry: {
                  type: 'Point',
                  coordinates: [parseFloat(centerLng), parseFloat(centerLat)]
                },
                $maxDistance: radius
              }
            }
          }).limit(200);
          
          // Count points by condition category
          const conditionCounts = {
            'Smooth Asphalt': 0,
            'Slightly Rough Asphalt': 0,
            'Gravel Road': 0,
            'Rough Gravel & Cobblestone': 0,
            'Potholes Road': 0,
            'Bump Road': 0,
            'Hazardous Roads (Severe)': 0
          };
          
          // Count points by condition
          areaPoints.forEach(point => {
            if (conditionCounts.hasOwnProperty(point.dominant_label)) {
              conditionCounts[point.dominant_label]++;
            }
          });
          
          // Calculate percentages
          const totalPoints = areaPoints.length;
          const conditionPercentages = {};
          
          if (totalPoints > 0) {
            Object.keys(conditionCounts).forEach(condition => {
              conditionPercentages[condition] = (conditionCounts[condition] / totalPoints) * 100;
            });
          }
          
          // Group conditions by severity
          const severityGroups = {
            low: ['Smooth Asphalt', 'Slightly Rough Asphalt'],
            medium: ['Gravel Road', 'Rough Gravel & Cobblestone'],
            high: ['Potholes Road', 'Bump Road', 'Hazardous Roads (Severe)']
          };
          
          // Calculate percentages by severity group
          const severityPercentages = {
            low: 0,
            medium: 0,
            high: 0
          };
          
          if (totalPoints > 0) {
            // Calculate percentage for each severity group
            Object.keys(severityGroups).forEach(severity => {
              const count = severityGroups[severity].reduce((sum, condition) => 
                sum + conditionCounts[condition], 0);
              severityPercentages[severity] = (count / totalPoints) * 100;
            });
          }
          
          // Determine the overall area quality
          let areaQuality = 'Excellent';
          
          if (severityPercentages.high > 50) {
            areaQuality = 'Poor';
          } else if (severityPercentages.high > 20 || severityPercentages.medium > 50) {
            areaQuality = 'Fair';
          } else if (severityPercentages.medium > 20) {
            areaQuality = 'Good';
          }
          
          res.status(200).json({
            totalPoints,
            conditionCounts,
            conditionPercentages,
            severityPercentages,
            areaQuality,
            radius
          });
        } catch (error) {
          console.error('Error getting area road condition stats:', error);
          res.status(500).json({ message: 'Failed to get area road condition stats' });
        }
      });
      
      // Get road condition heatmap data
      export const getRoadConditionHeatmap = expressAsyncHandler(async (req, res) => {
        const { bounds } = req.query; // Expected format: "minLat,minLng,maxLat,maxLng"
        
        try {
          let query = {};
          
          // If bounds are provided, use them to limit the query
          if (bounds) {
            const [minLat, minLng, maxLat, maxLng] = bounds.split(',').map(parseFloat);
            
            query = {
              'gps_coordinate.latitude': { $gte: minLat, $lte: maxLat },
              'gps_coordinate.longitude': { $gte: minLng, $lte: maxLng }
            };
          }
          
          // Get all road points in the area
          const roadPoints = await RoadPoint.find(query).limit(1000);
          
          // Transform the data for heatmap visualization
          const heatmapData = roadPoints.map(point => {
            // Determine intensity based on road condition (higher for worse conditions)
            let intensity = 0;
            
            switch (point.dominant_label) {
              case 'Smooth Asphalt':
                intensity = 1;
                break;
              case 'Slightly Rough Asphalt':
                intensity = 2;
                break;
              case 'Gravel Road':
                intensity = 3;
                break;
              case 'Rough Gravel & Cobblestone':
                intensity = 4;
                break;
              case 'Potholes Road':
                intensity = 5;
                break;
              case 'Bump Road':
                intensity = 6;
                break;
              case 'Hazardous Roads (Severe)':
                intensity = 7;
                break;
              default:
                intensity = 0;
            }
            
            return {
              latitude: point.gps_coordinate.latitude,
              longitude: point.gps_coordinate.longitude,
              intensity,
              condition: point.dominant_label
            };
          });
          
          res.status(200).json({
            heatmapData,
            pointCount: roadPoints.length
          });
        } catch (error) {
          console.error('Error getting road condition heatmap data:', error);
          res.status(500).json({ message: 'Failed to get road condition heatmap data' });
        }
      });
      