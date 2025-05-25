import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import util from 'util';
import Location from '../Models/LocationsModel.js';

// Convert exec to promise-based
const execPromise = util.promisify(exec);

// Get __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const getRoute = async (req, res) => {
  const { start_lat, start_lon, end_lat, end_lon } = req.body;

  // Validate input
  if (!start_lat || !start_lon || !end_lat || !end_lon) {
    return res.status(400).json({ message: 'Missing coordinates' });
  }

  try {
    // Step 1: Fetch MongoDB data
    const dbAttractions = await Location.find().lean();
    console.log(`Fetched ${dbAttractions.length} attractions from MongoDB`);

    // Step 2: Execute Python script, passing MongoDB data as a JSON string
    const pythonScriptPath = path.join(__dirname, '..', 'tourism_clustering', 'generate_data.py');
    const dbAttractionsJson = JSON.stringify(dbAttractions);
    const command = `python3 ${pythonScriptPath} --start_lat ${start_lat} --start_lon ${start_lon} --end_lat ${end_lat} --end_lon ${end_lon} --db_data '${dbAttractionsJson}'`;

    console.log('Executing command:', command);
    const { stdout, stderr } = await execPromise(command);

    if (stderr) {
      console.error('Python script stderr:', stderr);
      if (stderr.includes('Error') || stderr.includes('Exception')) {
        throw new Error(`Python script error: ${stderr}`);
      }
    }

    // Parse Python script output
    let data;
    try {
      data = JSON.parse(stdout);
    } catch (parseError) {
      console.error('Failed to parse Python output:', stdout);
      throw new Error('Invalid JSON from Python script');
    }

    if (data.error) {
      console.error('Python script returned an error:', data.error);
      return res.status(500).json({ message: data.error });
    }

    // Validate expected structure
    if (!data.attractions || !Array.isArray(data.attractions) || !data.route_coordinates || !Array.isArray(data.route_coordinates)) {
      console.error('Invalid data structure:', data);
      throw new Error('Python script returned invalid data structure');
    }

    // Transform file paths to URLs (if needed)
    if (data.generated_files && Array.isArray(data.generated_files)) {
      const baseUrl = `http://${req.headers.host}/tourism_clustering`;
      data.generated_files = data.generated_files.map(file => ({
        name: file,
        url: `${baseUrl}/${file}`,
      }));
    } else {
      data.generated_files = [];
    }

    console.log('Sending response:', data);
    res.status(200).json(data);
  } catch (error) {
    console.error('Error in getRoute:', error.message);
    res.status(500).json({ message: `Failed to process route data: ${error.message}` });
  }
};

// Function to manually add a location to the database
const addLocation = async (req, res) => {
  const { name, latitude, longitude, type, category, rating, description, image_urls, source } = req.body;

  // Validate required fields
  if (!name || !latitude || !longitude) {
    return res.status(400).json({ message: 'Missing required fields: name, latitude, and longitude are required' });
  }

  // Validate image_urls if provided
  if (image_urls && !Array.isArray(image_urls)) {
    return res.status(400).json({ message: 'image_urls must be an array of strings' });
  }
  if (image_urls) {
    for (const url of image_urls) {
      if (typeof url !== 'string' || !url.startsWith('http')) {
        return res.status(400).json({ message: 'Each image_url must be a valid URL string starting with http' });
      }
    }
  }

  try {
    const newLocation = new Location({
      name,
      latitude,
      longitude,
      type: type || 'attraction',
      category: category || 'unknown',
      rating: rating || 0.0,
      description: description || 'No description',
      image_urls: image_urls || [],  // Default to empty array if not provided
      source: source || 'database',
    });

    await newLocation.save();
    res.status(201).json({ message: 'Location added successfully', location: newLocation });
  } catch (error) {
    console.error('Error adding location:', error.message);
    res.status(500).json({ message: `Failed to add location: ${error.message}` });
  }
};

export default { getRoute, addLocation };