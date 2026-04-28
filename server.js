require("dotenv").config();
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");
const sequelize = require("./src/config/db");

// Routes
const authRoutes = require("./src/routes/auth.routes");
const userRoutes = require("./src/routes/user.routes");
const assetRoutes = require("./src/routes/asset.routes");
const earlyAccessRoutes = require("./src/routes/early-access.routes");
const articleRoutes = require("./src/routes/article.routes");
const galleryRoutes = require("./src/routes/gallery.routes");
const messageRoutes = require("./src/routes/message.routes");
const activityLogRoutes = require("./src/routes/activity-log.routes");
const settingsRoutes = require("./src/routes/settings.routes");
const dashboardRoutes = require("./src/routes/dashboard.routes");

// Models (ensure sync)
require("./src/models/user.model");
require("./src/models/otp.model");
require("./src/models/asset.model");
require("./src/models/early-access.model");
require("./src/models/early-access-registration.model");
require("./src/models/article.model");
require("./src/models/gallery.model");
require("./src/models/message.model");
require("./src/models/activity-log.model");
require("./src/models/company-profile.model");
require("./src/models/org-member.model");
require("./src/models/service.model");
require("./src/models/know-us.model");
require("./src/models/benefit.model");

const app = express();
const PORT = process.env.PORT || 4004;

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiters
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many login attempts, please try again later.' },
});

app.use(globalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

// Serve uploaded files
app.use("/uploads", express.static(uploadsDir));

// Health check
app.get("/health", (req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));

// Mount routes under /api
app.use("/api/auth", authRoutes);
app.use("/api/office/users", userRoutes);
app.use("/api", assetRoutes);
app.use("/api", earlyAccessRoutes);
app.use("/api", articleRoutes);
app.use("/api", galleryRoutes);
app.use("/api", messageRoutes);
app.use("/api", activityLogRoutes);
app.use("/api", settingsRoutes);
app.use("/api", dashboardRoutes);

// 404 handler
app.use((req, res) => res.status(404).json({ status: "error", message: "Route not found" }));

// Global error handler
app.use((err, req, res, next) => {
  // Payload too large (body-parser / multer)
  if (err.type === 'entity.too.large' || err.code === 'LIMIT_FILE_SIZE' || err.status === 413) {
    return res.status(413).json({ status: 'error', message: 'Payload too large. Maximum allowed size is 10MB per request.' });
  }
  // Rate limit (express-rate-limit passes err with status 429)
  if (err.status === 429) {
    return res.status(429).json({ status: 'error', message: err.message || 'Too many requests, please try again later.' });
  }
  console.error(err.stack);
  res.status(err.status || 500).json({ status: 'error', message: err.message || 'Internal server error' });
});

sequelize.sync({ alter: true }).then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}).catch((err) => {
  console.error("Failed to connect to database:", err.message);
  process.exit(1);
});

