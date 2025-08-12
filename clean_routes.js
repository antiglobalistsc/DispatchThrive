import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the routes file
const routesPath = path.join(__dirname, 'server', 'routes.ts');
let content = fs.readFileSync(routesPath, 'utf8');

// Remove admin-related functionality while preserving essential non-admin functionality
const adminRoutes = [
  // Admin routes to remove
  /app\.post\('\/api\/admin\/upload-owner-operators'[\s\S]*?}\);/g,
  /app\.post\('\/api\/admin\/upload-contacts-batch'[\s\S]*?}\);/g,
  /app\.get\('\/api\/admin\/owner-operators'[\s\S]*?}\);/g,
  /app\.get\('\/api\/admin\/users\/search'[\s\S]*?}\);/g,
  /app\.post\('\/api\/admin\/users\/:userId\/grant-trial'[\s\S]*?}\);/g,
  /app\.post\('\/api\/admin\/users\/:userId\/grant-credits'[\s\S]*?}\);/g,
  /app\.patch\('\/api\/admin\/users\/:userId\/role'[\s\S]*?}\);/g,
  
  // Admin middleware and other admin functions
  /const requireAdmin: RequestHandler[\s\S]*?};/g,
  /\/\/ Admin user privilege management endpoints[\s\S]*?}\);/g,
  /\/\/ Admin routes \(removed trial mode[\s\S]*?}\);/g,
];

// Remove admin routes
adminRoutes.forEach(pattern => {
  content = content.replace(pattern, '// Admin functionality removed\n');
});

// Clean up remaining admin role checks that don't belong to routes
content = content.replace(/if \(user\?.role === 'admin'\) \{[^}]*\}/g, '// Admin check removed');
content = content.replace(/if \(currentUser\?.role !== 'admin'\)[\s\S]*?}/g, '// Admin access check removed');

// Remove duplicate comments
content = content.replace(/(\/\/ Admin functionality removed\s*\n)+/g, '// Admin functionality removed\n');

// Write cleaned content back
fs.writeFileSync(routesPath, content);

console.log('✅ Admin routes cleaned from server/routes.ts');