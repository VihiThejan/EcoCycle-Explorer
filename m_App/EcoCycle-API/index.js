import bodyParser from 'body-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

// Import routes and controllers
import routes from './routes/routes.js';
import tourismController from './controllers/tourismController.js';

// Configuration
dotenv.config();
const app = express();

// Convert __dirname for ES6 modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }));
app.use(morgan('dev'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(cors());

// Serve static files
app.use(express.static('public'));
app.use('/uploads', express.static('public/uploads'));
app.use(
  '/tourism_clustering',
  express.static(path.join(__dirname, 'tourism_clustering')),
); // Serve generated maps and CSVs

const upload = multer({
  dest: 'public/uploads/',
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
});

// Add the get-route endpoint using the controller
app.post('/api/get-route', tourismController.getRoute);
app.post('/api/addLocation', tourismController.addLocation);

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

// General error handler
app.use((err, req, res, next) => {
  console.error('Error details:', err);
  res.status(500).send({ message: err.message || 'Something went wrong!' });
});

// Multer-specific error handler
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    res
      .status(413)
      .send({
        message:
          'File size is too large. Please upload a file smaller than 25MB.',
      });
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

app.get('/api/navigation/status', (req, res) => {
  res.status(200).json({
    status: 'online',
    message: 'Navigation services are operational',
  });
});

// Database connection
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log('Connected to database successfully 💰');
    
    // 🔥 CRITICAL FIX: Listen on all interfaces (0.0.0.0), not just localhost
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Server listening on http://0.0.0.0:${PORT}`);
      console.log(`📱 Mobile access: http://178.128.27.126:${PORT}`);
      console.log(`🌐 Local access: http://localhost:${PORT}`);
      console.log(`📊 Health check: http://178.128.27.126:${PORT}/api/alive`);
    });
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
  const sizes = [
    'Bytes',
    'KiB',
    'MiB',
    'GiB',
    'TiB',
    'PiB',
    'EiB',
    'ZiB',
    'YiB',
  ];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}