
import express from 'express';
import "dotenv/config";
import { ConnectDb } from './Config/ConnectDb.js';
import cors from 'cors';
import { router } from './Routers/Router.js';
import cookieParser from 'cookie-parser';
import AvailabilityRoutes from './Routers/AvailabilityRoutes.js'
import TaskIntegrationRoutes from "./Routers/TaskIntegrationRoutes.js";
import ZenSessionRoutes from "./Routers/ZenSessionRoutes.js";
import NotificationRoutes from "./Routers/NotificationRoutes.js";
import { startSessionReminderScheduler } from "./services/Zen/SessionReminderScheduler.js";



const app = express();
const port = process.env.PORT || 5000;

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174'
];

const isAllowedOrigin = (origin) => {
  if (!origin) return true;

  if (allowedOrigins.includes(origin)) {
    return true;
  }

  return (
    origin.startsWith('https://task-management-system-') &&
    origin.endsWith('-soumyakhare0001-1304s-projects.vercel.app')
  );
};

app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }

    console.error('Blocked CORS origin:', origin);
    return callback(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(cookieParser());
app.use("/api/notifications", NotificationRoutes);
app.get('/', (req, res) => {
  res.json('hello');
});

app.use('/api', router);
app.use('/api/zen/availability', AvailabilityRoutes);
app.use("/api/zen/tasks", TaskIntegrationRoutes);
router.use("/zen/sessions", ZenSessionRoutes);

const startServer = async () => {
  try {
    await ConnectDb();

    startSessionReminderScheduler();

    app.listen(port, () => {
      console.log("Listening on port:", port);
    });
  } catch (error) {
    console.error("Failed to connect to the database:", error);
    process.exit(1);
  }
};

startServer();
