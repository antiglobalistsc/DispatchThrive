import express, { type Request, Response, NextFunction } from "express";
import fileUpload from "express-fileupload";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();

// Custom domain handling with fallback to working URL
app.use((req, res, next) => {
  const host = req.get('host') || '';
  
  // If accessing broken custom domain, redirect to working development URL
  if (host === 'www.dispatchthrive.com' || host === 'dispatchthrive.com') {
    console.log(`Custom domain ${host} accessed - redirecting to working URL`);
    const workingUrl = 'https://9e6b1da6-25ea-4029-8920-f216b73acf6e-00-1kqt6vbj7uwss.janeway.replit.dev';
    return res.redirect(301, `${workingUrl}${req.originalUrl}`);
  }
  
  console.log(`Request: ${req.method} ${host}${req.originalUrl}`);
  
  // Handle other redirects normally
  if (req.secure && host.endsWith(':443')) {
    const cleanHost = host.replace(':443', '');
    return res.redirect(301, `https://${cleanHost}${req.originalUrl}`);
  }
  
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Add file upload middleware
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max file size
  useTempFiles: true,
  tempFileDir: '/tmp/'
}));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
