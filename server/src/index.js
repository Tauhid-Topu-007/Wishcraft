
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { nanoid } from 'nanoid';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

const uploadDir = path.resolve(__dirname, '../uploads');
fs.mkdirSync(uploadDir, { recursive: true });

// ========================================
// CORS CONFIGURATION
// ========================================

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174',
  'https://wishcraft-cyan-xi.vercel.app',
  ...(process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without origin (health checks, server-side tools)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.warn(`CORS blocked origin: ${origin}`);
    return callback(new Error('Origin not allowed by CORS'));
  },

  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

  allowedHeaders: ['Content-Type', 'Authorization'],

  credentials: true,

  optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

app.use(express.json({ limit: '1mb' }));

// ========================================
// STATIC FILES
// ========================================

app.use('/uploads', express.static(uploadDir));

// ========================================
// MONGODB SCHEMA
// ========================================

const schema = new mongoose.Schema({
  slug: {
    type: String,
    unique: true,
    index: true
  },
  creator: String,
  recipient: String,
  occasion: String,
  relationship: String,
  message: String,
  theme: String,
  photo: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Wish = mongoose.model('Wish', schema);

let dbReady = false;

// ========================================
// DATABASE CONNECTION
// ========================================

async function connectDatabase() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error('MONGO_URI is missing.');
    process.exit(1);
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000
  });

  dbReady = true;
  console.log('MongoDB connected successfully');
}

// ========================================
// IMAGE UPLOAD
// ========================================

const storage = multer.diskStorage({
  destination: uploadDir,

  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${nanoid(12)}${ext}`);
  }
});

const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024
  },

  fileFilter: (_req, file, cb) => {
    cb(null, /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype));
  }
});

// ========================================
// HEALTH CHECK
// ========================================

app.get('/api/health', (_req, res) => {
  res.status(dbReady ? 200 : 503).json({
    ok: dbReady,
    database: dbReady ? 'mongodb' : 'disconnected',
    message: 'WishCraft API is running'
  });
});

// ========================================
// CREATE GREETING
// ========================================

app.post('/api/wishes', upload.single('photo'), async (req, res) => {
  try {
    const {
      creator,
      recipient,
      occasion,
      relationship = 'Friend',
      message,
      theme
    } = req.body;

    if (![creator, recipient, occasion, message, theme].every(
      value => typeof value === 'string' && value.trim()
    )) {
      return res.status(400).json({
        error: 'Please complete all required fields.'
      });
    }

    if (![
      'new-year',
      'birthday',
      'anniversary',
      'valentines',
      'congratulations',
      'thank-you'
    ].includes(occasion)) {
      return res.status(400).json({
        error: 'Unsupported occasion.'
      });
    }

    if (![
      'midnight',
      'botanical',
      'sunset',
      'playful'
    ].includes(theme)) {
      return res.status(400).json({
        error: 'Unsupported theme.'
      });
    }

    const wish = {
      slug: nanoid(9),
      creator: creator.trim().slice(0, 60),
      recipient: recipient.trim().slice(0, 60),
      occasion,
      relationship: relationship.slice(0, 40),
      message: message.trim().slice(0, 1000),
      theme,
      photo: req.file ? `/uploads/${req.file.filename}` : '',
      createdAt: new Date()
    };

    const doc = await Wish.create(wish);

    return res.status(201).json({
      wish: doc.toObject()
    });

  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: 'Could not create your greeting.'
    });
  }
});

// ========================================
// GET GREETING BY SLUG
// ========================================

app.get('/api/wishes/:slug', async (req, res) => {
  try {
    const wish = await Wish.findOne({
      slug: req.params.slug
    }).lean();

    if (!wish) {
      return res.status(404).json({
        error: 'This greeting could not be found.'
      });
    }

    res.json({ wish });

  } catch (err) {
    console.error(err);

    res.status(500).json({
      error: 'Could not load greeting.'
    });
  }
});

// ========================================
// START SERVER
// ========================================

connectDatabase()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`WishCraft API running on port ${PORT}`);
      console.log('Allowed origins:', allowedOrigins);
    });
  })
  .catch(err => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });

// ========================================
// GRACEFUL SHUTDOWN
// ========================================

process.on('SIGINT', async () => {
  await mongoose.disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await mongoose.disconnect();
  process.exit(0);
});
