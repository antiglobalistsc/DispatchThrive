import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

if (!process.env.REPLIT_DOMAINS) {
  throw new Error("Environment variable REPLIT_DOMAINS not provided");
}

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  
  let sessionStore;
  try {
    // Try to use PostgreSQL session store
    const pgStore = connectPg(session);
    sessionStore = new pgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
      ttl: sessionTtl,
      tableName: "sessions",
    });
  } catch (error) {
    console.warn("PostgreSQL session store failed, using memory store:", error);
    // Fallback to memory store if PostgreSQL fails
    sessionStore = undefined;
  }
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: sessionTtl,
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(
  claims: any,
) {
  await storage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", true);
  
  // Debug: Log available domains
  console.log('REPLIT_DOMAINS environment variable:', process.env.REPLIT_DOMAINS);
  
  // Fix for production redirect issues
  app.use((req, res, next) => {
    // Remove port from host header in production to prevent redirect loops
    if (req.get('host')?.includes(':443')) {
      req.headers.host = req.get('host')?.replace(':443', '');
    }
    next();
  });
  
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user = {};
    updateUserSession(user, tokens);
    await upsertUser(tokens.claims());
    verified(null, user);
  };

  for (const domain of process.env
    .REPLIT_DOMAINS!.split(",")) {
    const strategy = new Strategy(
      {
        name: `replitauth:${domain}`,
        config,
        scope: "openid email profile offline_access",
        callbackURL: `https://${domain}/api/callback`,
      },
      verify,
    );
    passport.use(strategy);
  }

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    const strategyName = `replitauth:${req.hostname}`;
    console.log(`Login attempt for hostname: ${req.hostname}, strategy: ${strategyName}`);
    console.log(`Available domains: ${process.env.REPLIT_DOMAINS}`);
    
    // Emergency bypass for production domain issues
    if (req.hostname === 'www.dispatchthrive.com') {
      const configuredDomains = process.env.REPLIT_DOMAINS!.split(",");
      console.log(`Production login - domains: ${configuredDomains.join(', ')}`);
      
      // Try each configured domain until one works
      for (const domain of configuredDomains) {
        if (domain.includes('replit') || domain.includes('janeway')) {
          console.log(`Redirecting production login to working domain: ${domain}`);
          return res.redirect(`https://${domain}/api/login`);
        }
      }
    }
    
    // Check if domain is configured
    const configuredDomains = process.env.REPLIT_DOMAINS!.split(",");
    if (!configuredDomains.includes(req.hostname)) {
      console.error(`Domain ${req.hostname} not in configured domains: ${process.env.REPLIT_DOMAINS}`);
      
      // Try to find a working domain
      const workingDomain = configuredDomains.find(domain => 
        domain.includes('replit') || domain.includes('janeway')
      );
      
      if (workingDomain) {
        console.log(`Redirecting to working domain: ${workingDomain}`);
        return res.redirect(`https://${workingDomain}/api/login`);
      }
      
      return res.status(500).send(`
        <h1>Authentication Configuration Issue</h1>
        <p>Domain: <strong>${req.hostname}</strong></p>
        <p>Available domains: <strong>${process.env.REPLIT_DOMAINS}</strong></p>
        <p>Try accessing the site through the Replit development URL first.</p>
        <a href="/">← Back to Home</a>
      `);
    }
    
    passport.authenticate(strategyName, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    const strategyName = `replitauth:${req.hostname}`;
    console.log(`Callback for hostname: ${req.hostname}, strategy: ${strategyName}`);
    
    // Check if domain is configured
    const configuredDomains = process.env.REPLIT_DOMAINS!.split(",");
    if (!configuredDomains.includes(req.hostname)) {
      console.error(`Domain ${req.hostname} not in configured domains: ${process.env.REPLIT_DOMAINS}`);
      return res.status(500).send(`Authentication not configured for domain: ${req.hostname}. Please add this domain to REPLIT_DOMAINS environment variable.`);
    }
    
    passport.authenticate(strategyName, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/api/login",
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
        }).href
      );
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};
