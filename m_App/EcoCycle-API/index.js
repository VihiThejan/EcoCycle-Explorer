// import Packages
import bodyParser from 'body-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import helmet from 'helmet';
import http from 'http';
import mongoose from 'mongoose';
import morgan from 'morgan';
import multer from 'multer';
import axios from 'axios';
// import routes
import routes from './routes/routes.js';

//configuration
dotenv.config();
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }));
app.use(morgan('dev'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(cors());
// app.use(cors({
//   origin: ['http://localhost:3000', 'http://localhost:19000', 'http://localhost:19006'],
//   credentials: true
// }));

app.use(express.static('public'));
app.use('/uploads', express.static('public/uploads'));

// ML Service configuration
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5005';

// Add a global function to check ML service health
const checkMLServiceHealth = async () => {
  try {
    const response = await axios.get(`${ML_SERVICE_URL}/health`);
    console.log('ML Service health check:', response.data);
    return response.data.status === 'healthy';
  } catch (error) {
    console.error('ML Service health check failed:', error.message);
    return false;
  }
};

// Check ML service health on startup
checkMLServiceHealth()
  .then(isHealthy => {
    console.log(`ML Service is ${isHealthy ? 'healthy' : 'not available'}`);
    global.mlServiceAvailable = isHealthy;
    global.ML_SERVICE_URL = ML_SERVICE_URL;
  });

const upload = multer({
  dest: 'public/uploads/',
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
});

app.post('/api/upload', upload.single('file'), function (req, res) {
  if (!req.file) {
    return res.status(400).send({ message: 'No file uploaded!' });
  }

  const fileExtension = req.file.originalname.split('.').pop();
  const fileUrl = `http://${req.headers.host}/uploads/${req.file.filename}.${fileExtension}`;

  fs.rename(req.file.path, `${req.file.path}.${fileExtension}`, err => {
    if (err) {
      return res.status(500).send({ message: 'File processing error' });
    }
  });

  res.status(200).send({ fileUrl: fileUrl });
});

app.use((err, req, res, next) => {
  console.error('Error details:', err); // Log the full error
  res.status(500).send({ message: err.message || 'Something went wrong!' });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).send({ message: 'File size is too large. Please upload a file smaller than 25MB.' });
  } else {
      res.status(500).send({ message: 'Something went wrong!' });
  }
});

app.get('/server-files', function (req, res) {
  const files = fs.readdirSync('public/uploads', 'utf8');
  const response = [];
  var fullSize = 0;
  for (let file of files) {
    const fileSizeInBytes = fs.statSync('public/uploads/' + file).size;
    fullSize += fileSizeInBytes;
    response.push({
      name: req.protocol + '://' + req.headers.host + '/uploads/' + file,
      size: formatBytes(fileSizeInBytes),
    });
  }
  res.json({ totalSize: formatBytes(fullSize), files: response });
});


app.get('/api/alive', (req, res) => {
  res.status(200).json({ message: 'Server is alive!' });
});

// Add a navigation health check endpoint
app.get('/api/navigation/status', (req, res) => {
  res.status(200).json({ 
    status: 'online',
    message: 'Navigation services are operational'
  });
});

// Add ML service status endpoint
app.get('/api/ml-service/status', (req, res) => {
  res.status(200).json({ 
    available: global.mlServiceAvailable || false,
    url: ML_SERVICE_URL
  });
});

// Database connection
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log('Connected to database successfully 💰'),
      app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
  })
  .catch(err => {
    console.log(`connection error 💩: ${err}`);
  });

// Routers
app.use('/api', routes);

app.use((err, req, res, next) => {
  res.status(500).send({ message: err.message });
});


function formatBytes(bytes, decimals = 2) {
  if (!+bytes) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
