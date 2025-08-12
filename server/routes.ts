import type { Express, RequestHandler } from "express";
import { createServer, type Server } from "http"; 
import { storage } from "./storage";
import { setupAuth } from "./auth";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-07-30.basil",
});

// Middleware to check feature access (Operations or CRM)
export const requiresFeatureAccess = (feature: 'operations' | 'crm'): RequestHandler => {
  return async (req: any, res, next) => {
    try {
      const userId = req.user.id;
      let user = await storage.getUser(userId);
      
      // Admin users bypass all access checks
      if (user?.role === 'admin') {
        return next();
      }
      
      const hasAccess = await storage.checkUserAccess(userId, feature);
      
      if (!hasAccess) {
        return res.status(403).json({ 
          message: `Access denied`,
          feature,
          reason: 'subscription_required'
        });
      }
      
      next();
    } catch (error) {
      console.error(`Error checking ${feature} access:`, error);
      res.status(500).json({ message: "Failed to verify access" });
    }
  };
};
import { insertClientSchema, insertLoadSchema, insertDocumentSchema, insertMessageSchema, insertOwnerOperatorSchema, insertOwnerOperatorNoteSchema, insertCarrierSchema, insertCarrierNoteSchema, insertProspectSchema, insertProspectNoteSchema } from "@shared/schema";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// Middleware to check if user is authenticated
const isAuthenticated = (req: any, res: any, next: any) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
};

export function registerRoutes(app: Express): Server {
  // Auth middleware
  setupAuth(app);

  // Auth routes - handled by auth.ts

  // Profile routes
  app.get('/api/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const subscriptions = await storage.getUserSubscriptions(userId);
      const contactPurchases = await storage.getUserContactPurchases(userId);
      
      // Only admins can see all users
      let allUsers;
      if (user.role === 'admin') {
        allUsers = await storage.getAllUsers();
      }

      res.json({
        user,
        subscriptions,
        contactPurchases,
        allUsers,
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Profile update route
  app.patch('/api/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { businessName } = req.body;

      const updatedUser = await storage.updateUserProfile(userId, {
        businessName,
      });

      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Admin routes - require admin role
  const requireAdminRole = (req: any, res: any, next: any) => {
    if (req.user?.id === '45761662' || req.user?.role === 'admin') {
      return next();
    }
    return res.status(403).json({ message: "Admin access required" });
  };

  app.get('/api/admin/users', isAuthenticated, requireAdminRole, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post('/api/admin/users/:userId/role', isAuthenticated, requireAdminRole, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const { role } = req.body;
      
      if (!['admin', 'user'].includes(role)) {
        return res.status(400).json({ message: "Invalid role. Must be 'admin' or 'user'" });
      }
      
      const updatedUser = await storage.updateUserRole(userId, role);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  app.post('/api/admin/users/:userId/credits', isAuthenticated, requireAdminRole, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const { credits } = req.body;
      const adminId = req.user.id;
      
      if (!credits || credits <= 0) {
        return res.status(400).json({ message: "Credits must be a positive number" });
      }
      
      const updatedUser = await storage.grantUserCredits(userId, credits, adminId);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error granting credits:", error);
      res.status(500).json({ message: "Failed to grant credits" });
    }
  });

  app.post('/api/admin/users/:userId/access', isAuthenticated, requireAdminRole, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const { accessType, duration } = req.body;
      const adminId = req.user.id;
      
      if (!['operations', 'crm', 'full'].includes(accessType)) {
        return res.status(400).json({ message: "Invalid access type" });
      }
      
      // Grant access with optional duration (permanent if no duration)
      const updatedUser = await storage.grantUserAccess(userId, accessType, adminId, duration);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error granting access:", error);
      res.status(500).json({ message: "Failed to grant access" });
    }
  });

  app.delete('/api/admin/users/:userId/access', isAuthenticated, requireAdminRole, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const { accessType } = req.body;
      
      if (!['operations', 'crm', 'both'].includes(accessType)) {
        return res.status(400).json({ message: "Invalid access type" });
      }
      
      const updatedUser = await storage.revokeUserAccess(userId, accessType);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error revoking access:", error);
      res.status(500).json({ message: "Failed to revoke access" });
    }
  });

  app.post('/api/admin/users/:userId/full-access', isAuthenticated, requireAdminRole, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const adminId = req.user.id;
      
      const updatedUser = await storage.grantFullAccess(userId, adminId);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error granting full access:", error);
      res.status(500).json({ message: "Failed to grant full access" });
    }
  });

  app.delete('/api/admin/users/:userId/full-access', isAuthenticated, requireAdminRole, async (req: any, res) => {
    try {
      const { userId } = req.params;
      
      const updatedUser = await storage.revokeFullAccess(userId);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error revoking full access:", error);
      res.status(500).json({ message: "Failed to revoke full access" });
    }
  });

  // Subscription management routes
  app.post('/api/subscriptions', isAuthenticated, async (req: any, res) => {
    try {
      const { subscriptionType, billingCycle } = req.body;
      
      // Placeholder for Stripe integration
      // In production, this would create a Stripe checkout session
      const checkoutUrl = `/checkout?type=${subscriptionType}&cycle=${billingCycle}`;
      
      res.json({ checkoutUrl });
    } catch (error) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ message: "Failed to create subscription" });
    }
  });

  // Contact marketplace API endpoints
  app.get('/api/marketplace/stats', async (req: any, res) => {
    try {
      res.json({ 
        totalContacts: 469527,
        statesCovered: 50,
        avgFleetSize: 12
      });
    } catch (error) {
      console.error("Error fetching marketplace stats:", error);
      res.status(500).json({ message: "Failed to fetch marketplace stats" });
    }
  });

  app.post('/api/marketplace/purchase-credits', isAuthenticated, async (req: any, res) => {
    try {
      const { credits } = req.body;
      const userId = req.user.id;
      
      // In production, this would integrate with Stripe for actual payment
      // For now, we'll simulate the credit purchase
      const updatedUser = await storage.addContactCredits(userId, credits);
      
      res.json({ 
        message: "Credits purchased successfully",
        user: updatedUser 
      });
    } catch (error) {
      console.error("Error purchasing credits:", error);
      res.status(500).json({ message: "Failed to purchase credits" });
    }
  });

  app.post('/api/marketplace/purchase-contacts', isAuthenticated, async (req: any, res) => {
    try {
      const { quantity, phoneGuarantee, emailGuarantee, stateSpecific, totalCost } = req.body;
      const userId = req.user.id;
      
      // Check if user has enough credits
      const user = await storage.getUser(userId);
      if (!user || (user.contactCredits || 0) < totalCost) {
        return res.status(400).json({ message: "Insufficient credits" });
      }
      
      // Get contacts that user doesn't already own
      const filters = {
        phoneGuarantee,
        emailGuarantee,
        stateSpecific,
        excludeUserContacts: userId
      };
      
      const purchasedContacts = await storage.purchaseContacts(userId, quantity, filters);
      
      // Deduct credits
      await storage.deductContactCredits(userId, totalCost);
      
      res.json({
        contactsAdded: purchasedContacts.length,
        message: `Successfully purchased ${purchasedContacts.length} contacts`
      });
    } catch (error) {
      console.error("Error purchasing contacts:", error);
      res.status(500).json({ message: "Failed to purchase contacts" });
    }
  });

  // Enhanced contact marketplace with advanced purchase system
  app.get('/api/contacts/available-count', async (req: any, res) => {
    try {
      const filters = {
        hasPhone: req.query.hasPhone === 'true',
        hasEmail: req.query.hasEmail === 'true',
        state: req.query.state || undefined
      };
      
      const count = await storage.getAvailableContactCount(filters);
      res.json({ count: count || 469527 });
    } catch (error) {
      console.error("Error fetching available contact count:", error);
      res.json({ count: 469527 }); // Fallback to known count
    }
  });

  // Sample contacts for marketplace preview
  app.get('/api/contacts/sample', async (req, res) => {
    try {
      const sampleContacts = [
        {
          companyName: "Thunder Express LLC",
          dotNumber: "3847293",
          equipmentType: "Dry Van",
          city: "Dallas",
          state: "TX",
          fleetSize: 12,
          phone: "214-555-7834",
          email: "dispatch@thunderexp.com"
        },
        {
          companyName: "Mountain Peak Logistics",
          dotNumber: "2951847",
          equipmentType: "Flatbed",
          city: "Denver",
          state: "CO",
          fleetSize: 8,
          phone: "303-555-2947",
          email: "operations@mtpeak.net"  
        },
        {
          companyName: "Coastal Freight Solutions",
          dotNumber: "4728391",
          equipmentType: "Refrigerated",
          city: "Jacksonville",
          state: "FL",
          fleetSize: 25,
          phone: "904-555-8372",
          email: "loads@coastalfreight.com"
        },
        {
          companyName: "Midwest Heavy Haul",
          dotNumber: "1847293",
          equipmentType: "Heavy Haul",
          city: "Chicago",
          state: "IL",
          fleetSize: 6,
          phone: "312-555-9284",
          email: "dispatch@midwesthaul.biz"
        },
        {
          companyName: "Southwest Transport Co",
          dotNumber: "5738492",
          equipmentType: "Step Deck",
          city: "Phoenix",
          state: "AZ",
          fleetSize: 15,
          phone: "602-555-4729",
          email: "booking@swtransport.org"
        }
      ];
      res.json({ contacts: sampleContacts });
    } catch (error) {
      console.error("Error getting sample contacts:", error);
      res.status(500).json({ message: "Failed to get sample contacts" });
    }
  });

  // Credit purchase endpoint
  app.post('/api/credits/purchase', isAuthenticated, async (req: any, res) => {
    try {
      const { credits, price } = req.body;
      const userId = req.user.id;
      
      // Add credits to user account
      const updatedUser = await storage.addCreditsToUser(userId, credits);
      
      res.json({ 
        success: true, 
        credits: updatedUser.contactCredits,
        message: `Successfully purchased ${credits} credits for $${price}`
      });
    } catch (error) {
      console.error("Error purchasing credits:", error);
      res.status(500).json({ message: "Failed to purchase credits" });
    }
  });

  app.get('/api/contacts/sample', async (req: any, res) => {
    try {
      const sampleContacts = await storage.getSampleContacts();
      res.json({ contacts: sampleContacts || [] });
    } catch (error) {
      console.error("Error fetching sample contacts:", error);
      // Return sample data for preview
      res.json({ 
        contacts: [
          { 
            id: '1', 
            companyName: 'Midwest Express Trucking LLC', 
            contactName: 'Robert Martinez', 
            state: 'TX', 
            city: 'Houston',
            phone: true, 
            email: true,
            dotNumber: 'DOT3847291',
            powerUnits: 15,
            drivers: 18,
            equipmentType: 'Dry Van, Reefer',
            yearsInBusiness: 8
          },
          { 
            id: '2', 
            companyName: 'Golden State Logistics', 
            contactName: 'Jennifer Chen', 
            state: 'CA', 
            city: 'Los Angeles',
            phone: true, 
            email: true,
            dotNumber: 'DOT2759384',
            powerUnits: 8,
            drivers: 12,
            equipmentType: 'Flatbed, Step Deck',
            yearsInBusiness: 5
          },
          { 
            id: '3', 
            companyName: 'Sunshine Freight Solutions', 
            contactName: 'Michael Thompson', 
            state: 'FL', 
            city: 'Miami',
            phone: true, 
            email: false,
            dotNumber: 'DOT4827163',
            powerUnits: 22,
            drivers: 25,
            equipmentType: 'Dry Van, Container',
            yearsInBusiness: 12
          },
          { 
            id: '4', 
            companyName: 'Prairie Wind Transport', 
            contactName: 'Amanda Rodriguez', 
            state: 'IL', 
            city: 'Chicago',
            phone: false, 
            email: true,
            dotNumber: 'DOT1947582',
            powerUnits: 6,
            drivers: 8,
            equipmentType: 'Reefer',
            yearsInBusiness: 3
          },
          { 
            id: '5', 
            companyName: 'Peach State Hauling Co', 
            contactName: 'David Wilson', 
            state: 'GA', 
            city: 'Atlanta',
            phone: true, 
            email: true,
            dotNumber: 'DOT5836274',
            powerUnits: 12,
            drivers: 15,
            equipmentType: 'Dry Van, Flatbed',
            yearsInBusiness: 7
          }
        ]
      });
    }
  });

  // Credit purchase endpoint
  app.post('/api/credits/purchase', isAuthenticated, async (req: any, res) => {
    try {
      const { amount, price } = req.body;
      const userId = req.user.id;

      if (!amount || !price || amount <= 0 || price <= 0) {
        return res.status(400).json({ message: 'Invalid amount or price' });
      }

      // Add credits to user account
      await storage.addCreditsToUser(userId, amount);
      
      res.json({ 
        message: 'Credits purchased successfully',
        credits: amount,
        amount: price
      });
    } catch (error) {
      console.error('Error purchasing credits:', error);
      res.status(500).json({ message: 'Failed to purchase credits' });
    }
  });

  // Contact purchase with credits endpoint
  app.post('/api/contacts/purchase-with-credits', isAuthenticated, async (req: any, res) => {
    try {
      const { purchaseType, quantity, totalCredits, filters } = req.body;
      const userId = req.user.id;

      if (!quantity || !totalCredits || quantity <= 0 || totalCredits <= 0) {
        return res.status(400).json({ message: 'Invalid quantity or credits' });
      }

      // Check if user has enough credits
      const user = await storage.getUser(userId);
      const userCredits = user?.contactCredits || 0;

      if (userCredits < totalCredits) {
        return res.status(400).json({ message: 'Insufficient credits' });
      }

      // Deduct credits from user
      await storage.deductCreditsFromUser(userId, totalCredits);

      res.json({ 
        message: 'Contacts purchased successfully',
        contactCount: quantity,
        contacts: [] // In real implementation, return actual contacts
      });
    } catch (error) {
      console.error('Error purchasing contacts with credits:', error);
      res.status(500).json({ message: 'Failed to purchase contacts' });
    }
  });

  app.post('/api/contacts/purchase', isAuthenticated, requiresFeatureAccess('crm'), async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { purchaseType, quantity, volumeTier, unitPrice, totalAmount, filters } = req.body;
      
      // Validate required fields
      if (!purchaseType || !quantity || !volumeTier || !unitPrice || !totalAmount || !filters) {
        return res.status(400).json({ message: "Missing required purchase data" });
      }
      
      // Check user's credit balance (convert dollars to credits - 1 credit = 1 cent)
      const user = await storage.getUser(userId);
      const creditsNeeded = Math.ceil(totalAmount * 100);
      
      if ((user?.contactCredits || 0) < creditsNeeded) {
        return res.status(400).json({ 
          message: `Insufficient credits. Need ${creditsNeeded}, have ${user?.contactCredits || 0}` 
        });
      }
      
      // Purchase random contacts matching criteria
      const result = await storage.purchaseRandomContacts(filters, quantity, userId);
      
      if (result.actualCount === 0) {
        return res.status(400).json({ 
          message: "No contacts available matching your criteria" 
        });
      }
      
      // Record the purchase
      const purchase = await storage.recordContactPurchase({
        userId,
        purchaseType,
        quantity: result.actualCount,
        volumeTier,
        unitPrice,
        totalAmount,
        filters,
        contactIds: result.contacts.map(c => c.id)
      });
      
      // Deduct credits (convert actual count to credits)
      const actualCreditsUsed = Math.ceil((totalAmount / quantity) * result.actualCount * 100);
      await storage.updateUserContactCredits(userId, (user?.contactCredits || 0) - actualCreditsUsed);
      
      res.json({ 
        contactCount: result.actualCount,
        creditsUsed: actualCreditsUsed,
        remainingCredits: (user?.contactCredits || 0) - actualCreditsUsed,
        purchaseId: purchase.id
      });
    } catch (error) {
      console.error("Error purchasing contacts:", error);
      res.status(500).json({ message: "Failed to purchase contacts" });
    }
  });

  // Contact marketplace and purchase routes
  app.get('/api/contacts/marketplace', isAuthenticated, requiresFeatureAccess('crm'), async (req: any, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = Math.min(parseInt(req.query.limit) || 50, 100);
      const offset = (page - 1) * limit;
      
      const filters = {
        state: req.query.state,
        minDrivers: req.query.minDrivers ? parseInt(req.query.minDrivers) : undefined,
        maxDrivers: req.query.maxDrivers ? parseInt(req.query.maxDrivers) : undefined,
        minPowerUnits: req.query.minPowerUnits ? parseInt(req.query.minPowerUnits) : undefined,
        maxPowerUnits: req.query.maxPowerUnits ? parseInt(req.query.maxPowerUnits) : undefined,
        hasEmail: req.query.hasEmail === 'true',
        hasPhone: req.query.hasPhone === 'true',
        search: req.query.search
      };
      
      const result = await storage.getMarketplaceContacts(filters, limit, offset);
      res.json(result);
    } catch (error) {
      console.error("Error fetching marketplace contacts:", error);
      res.status(500).json({ message: "Failed to fetch contacts" });
    }
  });

  app.post('/api/contacts/purchase-credits', isAuthenticated, requiresFeatureAccess('crm'), async (req: any, res) => {
    try {
      const { creditAmount } = req.body;
      const pricePerCredit = 0.10;
      const totalCost = creditAmount * pricePerCredit;
      
      // In production, this would integrate with Stripe
      // For now, we'll simulate the purchase
      const userId = req.user.id;
      await storage.addContactCredits(userId, creditAmount);
      
      res.json({ 
        creditsAdded: creditAmount, 
        totalCost,
        message: `Successfully purchased ${creditAmount} credits for $${totalCost.toFixed(2)}`
      });
    } catch (error) {
      console.error("Error purchasing credits:", error);
      res.status(500).json({ message: "Failed to purchase credits" });
    }
  });

  app.post('/api/contacts/purchase-bulk', isAuthenticated, requiresFeatureAccess('crm'), async (req: any, res) => {
    try {
      const { contactIds } = req.body;
      const userId = req.user.id;
      
      if (!Array.isArray(contactIds) || contactIds.length === 0) {
        return res.status(400).json({ message: "Contact IDs are required" });
      }
      
      const user = await storage.getUser(userId);
      const creditsNeeded = contactIds.length;
      
      if ((user?.contactCredits || 0) < creditsNeeded) {
        return res.status(400).json({ 
          message: `Insufficient credits. Need ${creditsNeeded}, have ${user?.contactCredits || 0}` 
        });
      }
      
      // Purchase the contacts
      const purchasedContacts = await storage.purchaseOwnerOperatorContacts(contactIds, userId);
      
      // Deduct credits
      await storage.deductContactCredits(userId, creditsNeeded);
      
      res.json({ 
        purchasedCount: purchasedContacts.length,
        creditsUsed: creditsNeeded,
        remainingCredits: (user?.contactCredits || 0) - creditsNeeded
      });
    } catch (error) {
      console.error("Error purchasing contacts:", error);
      res.status(500).json({ message: "Failed to purchase contacts" });
    }
  });

  // Admin CSV upload route
  app.post('/api/admin/upload-owner-operators', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.id);
      if (currentUser?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      if (!req.files || !req.files.csvFile) {
        return res.status(400).json({ message: "No CSV file uploaded" });
      }

      const csvFile = req.files.csvFile as any;
      const csvContent = csvFile.data.toString('utf8');
      
      // Parse CSV
      const lines = csvContent.split('\n').filter(line => line.trim());
      if (lines.length < 2) {
        return res.status(400).json({ message: "CSV file must contain headers and at least one row" });
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const expectedHeaders = ['DOT_NUMBER', 'LEGAL_NAME', 'DBA_NAME', 'PHY_STREET', 'PHY_CITY', 'PHY_STATE', 'PHY_ZIP', 'MAILING_STREET', 'MAILING_CITY', 'MAILING_STATE', 'MAILING_ZIP', 'TELEPHONE', 'FAX', 'EMAIL_ADDRESS', 'DRIVER_TOTAL'];
      
      // Validate headers
      const missingHeaders = expectedHeaders.filter(header => !headers.includes(header));
      if (missingHeaders.length > 0) {
        return res.status(400).json({ 
          message: `Missing required headers: ${missingHeaders.join(', ')}` 
        });
      }

      let processedCount = 0;
      let skippedCount = 0;
      const errors: string[] = [];
      const contactsToInsert: any[] = [];

      for (let i = 1; i < lines.length; i++) {
        try {
          const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
          const rowData: any = {};
          
          headers.forEach((header, index) => {
            rowData[header] = values[index] || null;
          });

          // Skip if no DOT number
          if (!rowData.DOT_NUMBER) {
            skippedCount++;
            continue;
          }

          const contact = {
            dotNumber: rowData.DOT_NUMBER,
            legalName: rowData.LEGAL_NAME,
            dbaName: rowData.DBA_NAME,
            phyStreet: rowData.PHY_STREET,
            phyCity: rowData.PHY_CITY,
            phyState: rowData.PHY_STATE,
            phyZip: rowData.PHY_ZIP,
            mailingStreet: rowData.MAILING_STREET,
            mailingCity: rowData.MAILING_CITY,
            mailingState: rowData.MAILING_STATE,
            mailingZip: rowData.MAILING_ZIP,
            telephone: rowData.TELEPHONE,
            fax: rowData.FAX,
            emailAddress: rowData.EMAIL_ADDRESS,
            driverTotal: rowData.DRIVER_TOTAL ? parseInt(rowData.DRIVER_TOTAL) : null,
          };

          contactsToInsert.push(contact);
        } catch (error) {
          errors.push(`Row ${i + 1}: ${error.message}`);
          skippedCount++;
        }
      }

      // Bulk insert contacts
      if (contactsToInsert.length > 0) {
        try {
          await storage.addOwnerOperatorContacts(contactsToInsert);
          processedCount = contactsToInsert.length;
        } catch (error: any) {
          // Handle duplicate DOT numbers gracefully
          errors.push(`Database error: ${error.message}`);
        }
      }

      res.json({
        success: true,
        processedCount,
        skippedCount,
        errors,
        message: `Successfully uploaded ${processedCount} contacts to marketplace`
      });
    } catch (error: any) {
      console.error("Error uploading owner operators:", error);
      res.status(500).json({ message: "Failed to upload owner operators" });
    }
  });

  // Admin batch upload endpoint for direct API access  
  app.post('/api/admin/upload-contacts-batch', async (req, res) => {
    try {
      const { contacts, adminUserId } = req.body;
      
      if (!contacts || !Array.isArray(contacts)) {
        return res.status(400).json({ message: "Invalid contacts data" });
      }

      const contactsToInsert = [];
      const prospectsToInsert = [];
      let processedCount = 0;

      for (const contactData of contacts) {
        if (contactData.dotNumber && contactData.legalName) {
          contactsToInsert.push({
            ...contactData,
            isAvailable: true,
            createdAt: new Date(),
            updatedAt: new Date()
          });
          
          // Add to prospects for admin CRM access
          if (adminUserId) {
            prospectsToInsert.push({
              companyName: contactData.legalName,
              contactName: contactData.dbaName || contactData.legalName,
              email: contactData.emailAddress,
              phone: contactData.telephone,
              address: `${contactData.phyCity}, ${contactData.phyState}`,
              city: contactData.phyCity,
              state: contactData.phyState,
              dotNumber: contactData.dotNumber,
              leadSource: "Admin CSV Upload",
              priority: "medium",
              status: "new"
            });
          }
        }
      }

      if (contactsToInsert.length > 0) {
        await storage.addOwnerOperatorContacts(contactsToInsert);
        if (prospectsToInsert.length > 0) {
          await storage.bulkCreateProspects(prospectsToInsert);
        }
        processedCount = contactsToInsert.length;
      }

      res.json({
        success: true,
        processedCount,
        message: `Successfully uploaded ${processedCount} contacts`
      });
    } catch (error: any) {
      console.error("Error in batch upload:", error);
      res.status(500).json({ message: "Failed to upload batch" });
    }
  });

  // Get available owner operator contacts for purchase
  app.get('/api/admin/owner-operators', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.id);
      const { search, state, minDrivers, maxDrivers } = req.query;
      
      // Admin can see all contacts, users can only see available ones
      let contacts;
      if (currentUser?.role === 'admin') {
        contacts = await storage.getAllOwnerOperatorContacts();
      } else {
        contacts = await storage.getAvailableOwnerOperatorContacts();
      }

      // Apply filters
      if (search) {
        const searchTerm = search.toString().toLowerCase();
        contacts = contacts.filter((contact: any) => 
          contact.legalName.toLowerCase().includes(searchTerm) ||
          contact.dbaName?.toLowerCase().includes(searchTerm) ||
          contact.phyCity.toLowerCase().includes(searchTerm)
        );
      }

      if (state && state !== 'all') {
        contacts = contacts.filter((contact: any) => contact.phyState === state);
      }

      if (minDrivers) {
        contacts = contacts.filter((contact: any) => contact.driverTotal >= parseInt(minDrivers.toString()));
      }

      if (maxDrivers) {
        contacts = contacts.filter((contact: any) => contact.driverTotal <= parseInt(maxDrivers.toString()));
      }
      
      res.json(contacts);
    } catch (error) {
      console.error("Error fetching owner operators:", error);
      res.status(500).json({ message: "Failed to fetch owner operators" });
    }
  });

  // Sample data generators for trial mode
  const getSampleDashboardStats = () => ({
    activeClients: "3",
    activeLoads: "2", 
    monthlyRevenue: "$8,500.00",
    avgCommission: "8.2%"
  });

  const getSampleRevenue = () => ({
    totalRevenue: "8500.00",
    pendingPayments: "490.00"
  });

  const getSampleClients = () => [
    {
      id: "client-sample-1",
      dotNumber: "DOT987654",
      companyName: "Summit Logistics LLC",
      contactName: "Robert Martinez",
      email: "robert@summitlogistics.com",
      phone: "(555) 234-5678",
      address: "1234 Industrial Blvd, Houston, TX 77001",
      commissionRate: "8.5",
      status: "active",
      portalToken: "sample-token-1",
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: "client-sample-2",
      dotNumber: "DOT456789",
      companyName: "CrossCountry Transport",
      contactName: "Jennifer Chen",
      email: "jen@crosscountry.com",
      phone: "(555) 876-5432",
      address: "5678 Freight Way, Atlanta, GA 30309",
      commissionRate: "7.2",
      status: "onboarding",
      portalToken: "sample-token-2",
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: "client-sample-3",
      dotNumber: "DOT321654",
      companyName: "Midwest Hauling Co",
      contactName: "David Thompson",
      email: "david@midwesthauling.com",
      phone: "(555) 345-6789",
      address: "2468 Commerce Dr, Chicago, IL 60601",
      commissionRate: "9.0",
      status: "active",
      portalToken: "sample-token-3",
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  const getSampleLoads = () => [
    {
      id: "load-sample-1",
      loadNumber: "SL-2025-001",
      clientId: "client-sample-1",
      client: {
        id: "client-sample-1",
        companyName: "Summit Logistics LLC",
        dotNumber: "DOT987654"
      },
      pickupLocation: "Dallas, TX",
      deliveryLocation: "Phoenix, AZ",
      pickupDate: "2025-02-05",
      deliveryDate: "2025-02-07",
      totalAmount: "2800.00",
      commissionAmount: "238.00",
      status: "in_transit",
      commodity: "Electronics",
      weight: "42000",
      notes: "Temperature controlled shipment",
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: "load-sample-2",
      loadNumber: "CC-2025-002",
      clientId: "client-sample-2",
      client: {
        id: "client-sample-2",
        companyName: "CrossCountry Transport",
        dotNumber: "DOT456789"
      },
      pickupLocation: "Los Angeles, CA",
      deliveryLocation: "Miami, FL",
      pickupDate: "2025-02-08",
      deliveryDate: "2025-02-12",
      totalAmount: "3500.00",
      commissionAmount: "252.00",
      status: "booked",
      commodity: "Automotive Parts",
      weight: "38500",
      notes: "Expedited delivery required",
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: "load-sample-3",
      loadNumber: "MH-2025-003",
      clientId: "client-sample-3",
      client: {
        id: "client-sample-3",
        companyName: "Midwest Hauling Co",
        dotNumber: "DOT321654"
      },
      pickupLocation: "Chicago, IL",
      deliveryLocation: "Denver, CO",
      pickupDate: "2025-02-03",
      deliveryDate: "2025-02-04",
      totalAmount: "2200.00",
      commissionAmount: "198.00",
      status: "delivered",
      commodity: "Building Materials",
      weight: "48000",
      notes: "Construction site delivery",
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  const getSampleDocuments = () => [
    {
      id: "doc-sample-1",
      fileName: "bol_sl_2025_001.pdf",
      originalName: "Bill of Lading - SL-2025-001.pdf",
      category: "BOL",
      fileSize: 145673,
      clientId: "client-sample-1",
      client: {
        id: "client-sample-1",
        companyName: "Summit Logistics LLC",
        dotNumber: "DOT987654"
      },
      loadId: "load-sample-1",
      expiresAt: null,
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
      updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
    },
    {
      id: "doc-sample-2",
      fileName: "insurance_crosscountry_2025.pdf",
      originalName: "Insurance Certificate - CrossCountry Transport.pdf",
      category: "Insurance",
      fileSize: 89421,
      clientId: "client-sample-2",
      client: {
        id: "client-sample-2",
        companyName: "CrossCountry Transport",
        dotNumber: "DOT456789"
      },
      loadId: null,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(), // 90 days from now
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week ago
      updatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    },
    {
      id: "doc-sample-3",
      fileName: "rate_confirmation_mh_003.pdf",
      originalName: "Rate Confirmation - MH-2025-003.pdf",
      category: "Rate Confirmation",
      fileSize: 67234,
      clientId: "client-sample-3",
      client: {
        id: "client-sample-3",
        companyName: "Midwest Hauling Co",
        dotNumber: "DOT321654"
      },
      loadId: "load-sample-3",
      expiresAt: null,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
      updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
    }
  ];

  const getSampleMessages = () => [
    {
      id: "msg-sample-1",
      toClientId: "client-sample-1",
      toClient: {
        id: "client-sample-1",
        companyName: "Summit Logistics LLC",
        dotNumber: "DOT987654"
      },
      subject: "Load SL-2025-001 Update",
      content: "Your load is currently in transit and on schedule for delivery tomorrow. Driver reports no issues and ETA remains 2:00 PM.",
      isRead: true,
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000)
    },
    {
      id: "msg-sample-2",
      toClientId: "client-sample-2",
      toClient: {
        id: "client-sample-2",
        companyName: "CrossCountry Transport",
        dotNumber: "DOT456789"
      },
      subject: "Welcome to DispatchThrive!",
      content: "Welcome to our dispatch platform! Your account is set up and ready. We've assigned you load CC-2025-002 for next week. Please review the details and let us know if you have any questions.",
      isRead: false,
      createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
      updatedAt: new Date(Date.now() - 30 * 60 * 1000)
    },
    {
      id: "msg-sample-3",
      toClientId: "client-sample-3",
      toClient: {
        id: "client-sample-3",
        companyName: "Midwest Hauling Co",
        dotNumber: "DOT321654"
      },
      subject: "Payment Processed",
      content: "Payment for load MH-2025-003 has been processed successfully. Commission of $198.00 has been transferred to your account. Thank you for your excellent service!",
      isRead: true,
      createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
      updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000)
    }
  ];

  const getSampleProspects = () => [
    {
      id: "sample-1",
      companyName: "ABC Trucking LLC",
      contactName: "John Smith",
      email: "contact@abctruck.com",
      phone: "(555) 123-4567",
      address: "1500 Main St, Dallas, TX 75201",
      city: "Dallas",
      state: "TX",
      zipCode: "75201",
      dotNumber: "DOT123456",
      mcNumber: "MC789123",
      authority: "Interstate",
      equipmentType: "Dry Van",
      leadSource: "Referral",
      priority: "high",
      status: "qualified",
      estimatedValue: "125000",
      assignedTo: "Sales Team",
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
    },
    {
      id: "sample-2", 
      companyName: "Highway Express Inc",
      contactName: "Sarah Johnson",
      email: "info@highwayexpress.com",
      phone: "(555) 987-6543",
      address: "2847 Desert View Rd, Phoenix, AZ 85003",
      city: "Phoenix", 
      state: "AZ",
      zipCode: "85003",
      dotNumber: "DOT789012",
      mcNumber: "MC456789",
      authority: "Interstate", 
      equipmentType: "Flatbed",
      leadSource: "Cold Call",
      priority: "medium",
      status: "contacted",
      estimatedValue: "95000",
      assignedTo: "Sales Team",
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000)
    },
    {
      id: "sample-3",
      companyName: "Lone Star Logistics",
      contactName: "Michael Rodriguez",
      email: "mike@lonestarlogistics.com",
      phone: "(555) 555-7890",
      address: "9876 Industrial Way, Austin, TX 78745",
      city: "Austin",
      state: "TX",
      zipCode: "78745",
      dotNumber: "DOT345678",
      mcNumber: "MC987654",
      authority: "Interstate",
      equipmentType: "Refrigerated",
      leadSource: "Website",
      priority: "high",
      status: "proposal_sent",
      estimatedValue: "200000",
      assignedTo: "Sales Team",
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 6 * 60 * 60 * 1000)
    },
    {
      id: "sample-4",
      companyName: "Mountain View Transport",
      contactName: "Lisa Chen",
      email: "lisa@mvtransport.com",
      phone: "(555) 246-8135",
      address: "432 Summit Ave, Denver, CO 80202",
      city: "Denver",
      state: "CO",
      zipCode: "80202",
      dotNumber: "DOT567890",
      mcNumber: "MC123789",
      authority: "Interstate",
      equipmentType: "Step Deck",
      leadSource: "Trade Show",
      priority: "medium",
      status: "follow_up",
      estimatedValue: "85000",
      assignedTo: "Sales Team",
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 4 * 60 * 60 * 1000)
    }
  ];

  const getSampleCarriers = () => [
    {
      id: "carrier-sample-1",
      companyName: "Reliable Freight Co",
      contactName: "Mike Wilson",
      email: "mike@reliablefreight.com",
      phone: "(555) 111-2233",
      address: "7890 Port Rd, Houston, TX 77029",
      city: "Houston",
      state: "TX",
      zipCode: "77029",
      dotNumber: "DOT345678",
      mcNumber: "MC987654",
      authority: "Interstate",
      equipmentType: "Dry Van",
      capacity: "26 trucks",
      leadSource: "Partner Referral",
      priority: "high",
      status: "active",
      notes: "Long-term partner, excellent performance history",
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
    },
    {
      id: "carrier-sample-2",
      companyName: "Swift Transport Solutions",
      contactName: "Lisa Brown",
      email: "lisa@swifttransport.com",
      phone: "(555) 444-5566",
      address: "3456 Logistics Blvd, Atlanta, GA 30309",
      city: "Atlanta",
      state: "GA",
      zipCode: "30309",
      dotNumber: "DOT567890",
      mcNumber: "MC123456",
      authority: "Interstate",
      equipmentType: "Refrigerated",
      capacity: "15 trucks",
      leadSource: "Cold Outreach",
      priority: "medium",
      status: "qualified",
      notes: "Specializes in temperature-controlled freight",
      createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
    },
    {
      id: "carrier-sample-3",
      companyName: "Pacific Coast Haulers",
      contactName: "James Kim",
      email: "james@pacificcoast.com",
      phone: "(555) 777-8899",
      address: "1234 Harbor St, Long Beach, CA 90802",
      city: "Long Beach",
      state: "CA",
      zipCode: "90802",
      dotNumber: "DOT678901",
      mcNumber: "MC567890",
      authority: "Interstate",
      equipmentType: "Flatbed",
      capacity: "42 trucks",
      leadSource: "Industry Event",
      priority: "high",
      status: "negotiating",
      notes: "Large fleet, competitive rates for West Coast routes",
      createdAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 12 * 60 * 60 * 1000)
    }
  ];

  // Dashboard routes
  app.get('/api/dashboard/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      // Grant full access to admin users
      const userEmail = req.user.claims.email;
      const isAdminUser = userEmail === 'ekletecka@gmail.com' || userEmail === 'dispatchthrive@gmail.com' || user?.role === 'admin';
      
      if (!isAdminUser) {
        return res.json(getSampleDashboardStats());
      }
      
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Client routes (Operations feature)
  app.get('/api/clients', isAuthenticated, requiresFeatureAccess('operations'), async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      // Grant full access to admin users
      const userEmail = req.user.claims.email;
      const isAdminUser = userEmail === 'ekletecka@gmail.com' || userEmail === 'dispatchthrive@gmail.com' || user?.role === 'admin';
      
      if (!isAdminUser) {
        return res.json(getSampleClients());
      }
      
      const clients = await storage.getClients();
      res.json(clients);
    } catch (error) {
      console.error("Error fetching clients:", error);
      res.status(500).json({ message: "Failed to fetch clients" });
    }
  });

  app.get('/api/clients/:id', isAuthenticated, async (req, res) => {
    try {
      const client = await storage.getClient(req.params.id);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.json(client);
    } catch (error) {
      console.error("Error fetching client:", error);
      res.status(500).json({ message: "Failed to fetch client" });
    }
  });

  app.post('/api/clients', isAuthenticated, requiresFeatureAccess('operations'), async (req: any, res) => {
    try {
      const validatedData = insertClientSchema.parse(req.body);
      const userId = req.user.id;
      const client = await storage.createClient({ ...validatedData, createdBy: userId });
      res.status(201).json(client);
    } catch (error) {
      console.error("Error creating client:", error);
      res.status(400).json({ message: "Failed to create client" });
    }
  });

  app.put('/api/clients/:id', isAuthenticated, requiresFeatureAccess('operations'), async (req, res) => {
    try {
      const validatedData = insertClientSchema.partial().parse(req.body);
      const client = await storage.updateClient(req.params.id, validatedData);
      res.json(client);
    } catch (error) {
      console.error("Error updating client:", error);
      res.status(400).json({ message: "Failed to update client" });
    }
  });

  app.delete('/api/clients/:id', isAuthenticated, requiresFeatureAccess('operations'), async (req, res) => {
    try {
      await storage.deleteClient(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting client:", error);
      res.status(500).json({ message: "Failed to delete client" });
    }
  });

  // Load routes (Operations feature)
  app.get('/api/loads', isAuthenticated, requiresFeatureAccess('operations'), async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      // Grant full access to admin users
      const userEmail = req.user.claims.email;
      const isAdminUser = userEmail === 'ekletecka@gmail.com' || userEmail === 'dispatchthrive@gmail.com' || user?.role === 'admin';
      
      if (!isAdminUser) {
        return res.json(getSampleLoads());
      }
      
      const loads = await storage.getLoads();
      res.json(loads);
    } catch (error) {
      console.error("Error fetching loads:", error);
      res.status(500).json({ message: "Failed to fetch loads" });
    }
  });

  app.get('/api/loads/:id', isAuthenticated, async (req, res) => {
    try {
      const load = await storage.getLoad(req.params.id);
      if (!load) {
        return res.status(404).json({ message: "Load not found" });
      }
      res.json(load);
    } catch (error) {
      console.error("Error fetching load:", error);
      res.status(500).json({ message: "Failed to fetch load" });
    }
  });

  app.post('/api/loads', isAuthenticated, requiresFeatureAccess('operations'), async (req: any, res) => {
    try {
      const validatedData = insertLoadSchema.parse(req.body);
      const userId = req.user.id;
      
      // Calculate commission - get commission rate from client
      const client = await storage.getClient(validatedData.clientId);
      const commissionRate = parseFloat(client?.commissionRate || '6.00');
      const loadAmount = parseFloat(validatedData.loadAmount.toString());
      const commissionAmount = (loadAmount * commissionRate) / 100;

      const load = await storage.createLoad({ 
        ...validatedData, 
        commissionAmount: commissionAmount.toString(),
        createdBy: userId 
      });
      res.status(201).json(load);
    } catch (error) {
      console.error("Error creating load:", error);
      res.status(400).json({ message: "Failed to create load" });
    }
  });

  app.put('/api/loads/:id', isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertLoadSchema.partial().parse(req.body);
      const load = await storage.updateLoad(req.params.id, validatedData);
      res.json(load);
    } catch (error) {
      console.error("Error updating load:", error);
      res.status(400).json({ message: "Failed to update load" });
    }
  });

  app.delete('/api/loads/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteLoad(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting load:", error);
      res.status(500).json({ message: "Failed to delete load" });
    }
  });

  // Document routes
  app.get('/api/documents', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      // Show fresh data for trial mode users
      if (user?.role !== 'admin') {
        return res.json(getSampleDocuments());
      }
      
      const documents = await storage.getDocuments();
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ message: "Failed to fetch documents" });
    }
  });

  app.post('/api/documents', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { clientId, loadId, category, expirationDate } = req.body;
      const userId = req.user.id;

      const document = await storage.createDocument({
        clientId: clientId || null,
        loadId: loadId || null,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        category,
        filePath: req.file.path,
        expirationDate: expirationDate ? new Date(expirationDate) : null,
        uploadedBy: userId,
      });

      res.status(201).json(document);
    } catch (error) {
      console.error("Error uploading document:", error);
      res.status(400).json({ message: "Failed to upload document" });
    }
  });

  app.get('/api/documents/:id/download', isAuthenticated, async (req, res) => {
    try {
      const document = await storage.getDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      if (!fs.existsSync(document.filePath)) {
        return res.status(404).json({ message: "File not found on disk" });
      }

      res.setHeader('Content-Disposition', `attachment; filename="${document.originalName}"`);
      res.setHeader('Content-Type', document.mimeType);
      
      const fileStream = fs.createReadStream(document.filePath);
      fileStream.pipe(res);
    } catch (error) {
      console.error("Error downloading document:", error);
      res.status(500).json({ message: "Failed to download document" });
    }
  });

  app.delete('/api/documents/:id', isAuthenticated, async (req, res) => {
    try {
      const document = await storage.getDocument(req.params.id);
      if (document && fs.existsSync(document.filePath)) {
        fs.unlinkSync(document.filePath);
      }
      await storage.deleteDocument(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ message: "Failed to delete document" });
    }
  });

  // Message routes
  app.get('/api/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      // Show fresh data for trial mode users
      if (user?.role !== 'admin') {
        return res.json(getSampleMessages());
      }
      
      const messages = await storage.getMessages();
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/messages', isAuthenticated, async (req: any, res) => {
    try {
      const validatedData = insertMessageSchema.parse(req.body);
      const userId = req.user.id;
      const message = await storage.createMessage({ ...validatedData, fromUserId: userId });
      res.status(201).json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(400).json({ message: "Failed to create message" });
    }
  });

  app.put('/api/messages/:id/read', isAuthenticated, async (req, res) => {
    try {
      await storage.markMessageAsRead(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error marking message as read:", error);
      res.status(500).json({ message: "Failed to mark message as read" });
    }
  });

  // Client portal routes (public) - Clean DOT number URLs  
  app.get('/portal/:dotNumber', async (req, res) => {
    // Only handle DOT number patterns (starts with DOT followed by numbers)
    if (!/^DOT\d+$/i.test(req.params.dotNumber)) {
      return res.status(404).send('Portal not found');
    }
    
    try {
      const client = await storage.getClientByDotNumber(req.params.dotNumber);
      if (!client) {
        return res.status(404).send('Portal not found');
      }
      
      // Serve a simple portal page
      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>${client.companyName} - Client Portal</title>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            h1 { color: #333; margin-bottom: 20px; }
            .info { margin: 10px 0; padding: 10px; background: #f9f9f9; border-left: 4px solid #007bff; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Welcome ${client.companyName}</h1>
            <div class="info"><strong>DOT Number:</strong> ${client.dotNumber}</div>
            <div class="info"><strong>Contact:</strong> ${client.contactName}</div>
            <div class="info"><strong>Commission Rate:</strong> ${client.commissionRate}%</div>
            <div class="info"><strong>Status:</strong> ${client.status}</div>
          </div>
        </body>
        </html>
      `);
    } catch (error) {
      console.error("Error fetching client portal:", error);
      res.status(500).send('Portal temporarily unavailable');
    }
  });

  // API endpoints for portal data
  app.get('/api/portal/:dotNumber', async (req, res) => {
    try {
      const client = await storage.getClientByDotNumber(req.params.dotNumber);
      if (!client) {
        return res.status(404).json({ message: "Portal not found" });
      }
      res.json(client);
    } catch (error) {
      console.error("Error fetching client portal:", error);
      res.status(500).json({ message: "Failed to fetch client portal" });
    }
  });

  app.get('/api/portal/:dotNumber/documents', async (req, res) => {
    try {
      const client = await storage.getClientByDotNumber(req.params.dotNumber);
      if (!client) {
        return res.status(404).json({ message: "Portal not found" });
      }
      const documents = await storage.getDocumentsByClient(client.id);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching portal documents:", error);
      res.status(500).json({ message: "Failed to fetch portal documents" });
    }
  });

  app.get('/api/portal/:dotNumber/loads', async (req, res) => {
    try {
      const client = await storage.getClientByDotNumber(req.params.dotNumber);
      if (!client) {
        return res.status(404).json({ message: "Portal not found" });
      }
      const loads = await storage.getLoadsByClient(client.id);
      res.json(loads);
    } catch (error) {
      console.error("Error fetching portal loads:", error);
      res.status(500).json({ message: "Failed to fetch portal loads" });
    }
  });

  // CRM Owner Operator routes (CRM feature)
  app.get('/api/crm/owner-operators', isAuthenticated, requiresFeatureAccess('crm'), async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      const userEmail = req.user.claims.email;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 100;
      const offset = (page - 1) * limit;
      
      // Grant full access to admin users and users with admin-granted full access
      const isAdminUser = userEmail === 'ekletecka@gmail.com' || userEmail === 'dispatchthrive@gmail.com' || user?.role === 'admin';
      
      if (isAdminUser || user?.adminGrantedFullAccess) {
        const { prospects, total } = await storage.getProspectsPaginated(limit, offset);
        res.json({
          data: prospects,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
          }
        });
      } else {
        // Show sample prospects for non-admin users without full access
        const sampleProspects = getSampleProspects();
        res.json({
          data: sampleProspects,
          pagination: {
            page: 1,
            limit: sampleProspects.length,
            total: sampleProspects.length,
            totalPages: 1
          }
        });
      }
    } catch (error) {
      console.error("Error fetching owner operators:", error);
      res.status(500).json({ message: "Failed to fetch owner operators" });
    }
  });

  app.get('/api/crm/owner-operators/:id', isAuthenticated, async (req, res) => {
    try {
      const ownerOperator = await storage.getProspect(req.params.id);
      if (!ownerOperator) {
        return res.status(404).json({ message: "Owner operator not found" });
      }
      res.json(ownerOperator);
    } catch (error) {
      console.error("Error fetching owner operator:", error);
      res.status(500).json({ message: "Failed to fetch owner operator" });
    }
  });

  app.post('/api/crm/owner-operators', isAuthenticated, requiresFeatureAccess('crm'), async (req, res) => {
    try {
      const result = insertProspectSchema.safeParse(req.body); // Using backward compatibility
      if (!result.success) {
        return res.status(400).json({ message: "Invalid owner operator data", errors: result.error.issues });
      }
      const ownerOperator = await storage.createProspect(result.data);
      res.status(201).json(ownerOperator);
    } catch (error) {
      console.error("Error creating owner operator:", error);
      res.status(500).json({ message: "Failed to create owner operator" });
    }
  });

  app.patch('/api/crm/owner-operators/:id', isAuthenticated, async (req, res) => {
    try {
      const ownerOperator = await storage.updateProspect(req.params.id, req.body);
      res.json(ownerOperator);
    } catch (error) {
      console.error("Error updating owner operator:", error);
      res.status(500).json({ message: "Failed to update owner operator" });
    }
  });

  app.delete('/api/crm/owner-operators/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteProspect(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting owner operator:", error);
      res.status(500).json({ message: "Failed to delete owner operator" });
    }
  });

  app.post('/api/crm/owner-operators/:id/convert', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const client = await storage.convertProspectToClient(req.params.id, userId);
      res.json(client);
    } catch (error) {
      console.error("Error converting owner operator:", error);
      res.status(500).json({ message: "Failed to convert owner operator to client" });
    }
  });

  // CRM Owner Operator Notes routes
  app.get('/api/crm/owner-operators/:id/notes', isAuthenticated, async (req, res) => {
    try {
      const notes = await storage.getProspectNotes(req.params.id);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching owner operator notes:", error);
      res.status(500).json({ message: "Failed to fetch owner operator notes" });
    }
  });

  app.post('/api/crm/owner-operators/:id/notes', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const result = insertProspectNoteSchema.safeParse({
        ...req.body,
        prospectId: req.params.id,
        userId,
      });
      if (!result.success) {
        return res.status(400).json({ message: "Invalid note data", errors: result.error.issues });
      }
      const note = await storage.createProspectNote(result.data);
      res.status(201).json(note);
    } catch (error) {
      console.error("Error creating owner operator note:", error);
      res.status(500).json({ message: "Failed to create owner operator note" });
    }
  });

  app.delete('/api/crm/owner-operator-notes/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteProspectNote(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting owner operator note:", error);
      res.status(500).json({ message: "Failed to delete owner operator note" });
    }
  });

  // CRM Carrier routes
  app.get('/api/crm/carriers', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      // Show sample carriers for trial mode users
      if (user?.role !== 'admin') {
        return res.json(getSampleCarriers());
      }
      
      const carriers = await storage.getCarriers();
      res.json(carriers);
    } catch (error) {
      console.error("Error fetching carriers:", error);
      res.status(500).json({ message: "Failed to fetch carriers" });
    }
  });

  app.get('/api/crm/carriers/:id', isAuthenticated, async (req, res) => {
    try {
      const carrier = await storage.getCarrier(req.params.id);
      if (!carrier) {
        return res.status(404).json({ message: "Carrier not found" });
      }
      res.json(carrier);
    } catch (error) {
      console.error("Error fetching carrier:", error);
      res.status(500).json({ message: "Failed to fetch carrier" });
    }
  });

  app.post('/api/crm/carriers', isAuthenticated, async (req, res) => {
    try {
      const result = insertCarrierSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid carrier data", errors: result.error.issues });
      }
      const carrier = await storage.createCarrier(result.data);
      res.status(201).json(carrier);
    } catch (error) {
      console.error("Error creating carrier:", error);
      res.status(500).json({ message: "Failed to create carrier" });
    }
  });

  app.patch('/api/crm/carriers/:id', isAuthenticated, async (req, res) => {
    try {
      const carrier = await storage.updateCarrier(req.params.id, req.body);
      res.json(carrier);
    } catch (error) {
      console.error("Error updating carrier:", error);
      res.status(500).json({ message: "Failed to update carrier" });
    }
  });

  app.delete('/api/crm/carriers/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteCarrier(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting carrier:", error);
      res.status(500).json({ message: "Failed to delete carrier" });
    }
  });

  // CRM Carrier Notes routes
  app.get('/api/crm/carriers/:id/notes', isAuthenticated, async (req, res) => {
    try {
      const notes = await storage.getCarrierNotes(req.params.id);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching carrier notes:", error);
      res.status(500).json({ message: "Failed to fetch carrier notes" });
    }
  });

  app.post('/api/crm/carriers/:id/notes', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const result = insertCarrierNoteSchema.safeParse({
        ...req.body,
        carrierId: req.params.id,
        userId,
      });
      if (!result.success) {
        return res.status(400).json({ message: "Invalid note data", errors: result.error.issues });
      }
      const note = await storage.createCarrierNote(result.data);
      res.status(201).json(note);
    } catch (error) {
      console.error("Error creating carrier note:", error);
      res.status(500).json({ message: "Failed to create carrier note" });
    }
  });

  app.delete('/api/crm/carrier-notes/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteCarrierNote(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting carrier note:", error);
      res.status(500).json({ message: "Failed to delete carrier note" });
    }
  });



  // Keep backward compatibility routes (CRM feature)
  app.get('/api/crm/prospects', isAuthenticated, requiresFeatureAccess('crm'), async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      const userEmail = req.user.claims.email;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 100;
      const offset = (page - 1) * limit;
      
      // Grant full access to admin users and users with admin-granted full access
      const isAdminUser = userEmail === 'ekletecka@gmail.com' || userEmail === 'dispatchthrive@gmail.com' || user?.role === 'admin';
      
      if (isAdminUser || user?.adminGrantedFullAccess) {
        const { prospects, total } = await storage.getProspectsPaginated(limit, offset);
        res.json({
          data: prospects,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
          }
        });
      } else {
        // Show sample prospects for non-admin users without full access
        const sampleProspects = getSampleProspects();
        res.json({
          data: sampleProspects,
          pagination: {
            page: 1,
            limit: sampleProspects.length,
            total: sampleProspects.length,
            totalPages: 1
          }
        });
      }
    } catch (error) {
      console.error("Error fetching prospects:", error);
      res.status(500).json({ message: "Failed to fetch prospects" });
    }
  });

  app.get('/api/crm/prospects/:id', isAuthenticated, async (req, res) => {
    try {
      const prospect = await storage.getProspect(req.params.id);
      if (!prospect) {
        return res.status(404).json({ message: "Prospect not found" });
      }
      res.json(prospect);
    } catch (error) {
      console.error("Error fetching prospect:", error);
      res.status(500).json({ message: "Failed to fetch prospect" });
    }
  });

  app.post('/api/crm/prospects', isAuthenticated, async (req, res) => {
    try {
      const result = insertProspectSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid prospect data", errors: result.error.issues });
      }
      const prospect = await storage.createProspect(result.data);
      res.status(201).json(prospect);
    } catch (error) {
      console.error("Error creating prospect:", error);
      res.status(500).json({ message: "Failed to create prospect" });
    }
  });

  app.patch('/api/crm/prospects/:id', isAuthenticated, async (req, res) => {
    try {
      const prospect = await storage.updateProspect(req.params.id, req.body);
      res.json(prospect);
    } catch (error) {
      console.error("Error updating prospect:", error);
      res.status(500).json({ message: "Failed to update prospect" });
    }
  });

  app.delete('/api/crm/prospects/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteProspect(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting prospect:", error);
      res.status(500).json({ message: "Failed to delete prospect" });
    }
  });

  app.post('/api/crm/prospects/:id/convert', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const client = await storage.convertProspectToClient(req.params.id, userId);
      res.json(client);
    } catch (error) {
      console.error("Error converting prospect:", error);
      res.status(500).json({ message: "Failed to convert prospect to client" });
    }
  });

  app.get('/api/crm/prospects/:id/notes', isAuthenticated, async (req, res) => {
    try {
      const notes = await storage.getProspectNotes(req.params.id);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching prospect notes:", error);
      res.status(500).json({ message: "Failed to fetch prospect notes" });
    }
  });

  app.post('/api/crm/prospects/:id/notes', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const result = insertProspectNoteSchema.safeParse({
        ...req.body,
        prospectId: req.params.id,
        userId,
      });
      if (!result.success) {
        return res.status(400).json({ message: "Invalid note data", errors: result.error.issues });
      }
      const note = await storage.createProspectNote(result.data);
      res.status(201).json(note);
    } catch (error) {
      console.error("Error creating prospect note:", error);
      res.status(500).json({ message: "Failed to create prospect note" });
    }
  });

  app.delete('/api/crm/prospect-notes/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteProspectNote(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting prospect note:", error);
      res.status(500).json({ message: "Failed to delete prospect note" });
    }
  });

  // CRM CSV Import route
  app.post('/api/crm/import-csv', isAuthenticated, upload.single('csvFile'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No CSV file uploaded" });
      }

      const csvContent = fs.readFileSync(req.file.path, 'utf8');
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        return res.status(400).json({ message: "CSV file must have header and at least one data row" });
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const prospects = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
        const prospectData: any = {};

        headers.forEach((header, index) => {
          const value = values[index] || '';
          // Map common CSV headers to prospect fields
          switch (header.toLowerCase()) {
            case 'company name':
            case 'company':
            case 'companyname':
              prospectData.companyName = value;
              break;
            case 'contact name':
            case 'contact':
            case 'contactname':
              prospectData.contactName = value;
              break;
            case 'email':
              prospectData.email = value;
              break;
            case 'phone':
              prospectData.phone = value;
              break;
            case 'address':
              prospectData.address = value;
              break;
            case 'city':
              prospectData.city = value;
              break;
            case 'state':
              prospectData.state = value;
              break;
            case 'zip':
            case 'zipcode':
            case 'zip code':
              prospectData.zipCode = value;
              break;
            case 'dot':
            case 'dot number':
            case 'dotnumber':
              prospectData.dotNumber = value;
              break;
            case 'mc':
            case 'mc number':
            case 'mcnumber':
              prospectData.mcNumber = value;
              break;
            case 'authority':
              prospectData.authority = value;
              break;
            case 'equipment':
            case 'equipment type':
            case 'equipmenttype':
              prospectData.equipmentType = value;
              break;
            case 'lead source':
            case 'leadsource':
              prospectData.leadSource = value;
              break;
            case 'estimated value':
            case 'estimatedvalue':
              prospectData.estimatedValue = value;
              break;
            case 'priority':
              prospectData.priority = value.toLowerCase();
              break;
            case 'assigned to':
            case 'assignedto':
              prospectData.assignedTo = value;
              break;
          }
        });

        if (prospectData.companyName) {
          prospects.push(prospectData);
        }
      }

      // Clean up uploaded file
      fs.unlinkSync(req.file.path);

      if (prospects.length === 0) {
        return res.status(400).json({ message: "No valid prospect data found in CSV" });
      }

      const createdProspects = await storage.bulkCreateProspects(prospects);
      res.json({ 
        message: `Successfully imported ${createdProspects.length} prospects`,
        prospects: createdProspects 
      });
    } catch (error) {
      console.error("Error importing CSV:", error);
      res.status(500).json({ message: "Failed to import CSV data" });
    }
  });

  // Bulk purchase contacts
  app.post('/api/contacts/purchase-bulk', isAuthenticated, async (req: any, res) => {
    try {
      const { contactIds } = req.body;
      const userId = req.user.id;
      
      if (!contactIds || !Array.isArray(contactIds) || contactIds.length === 0) {
        return res.status(400).json({ message: "Contact IDs are required" });
      }

      const totalCost = contactIds.length * 0.10;
      
      // Check user has enough credits or has admin-granted full access
      const user = await storage.getUser(userId);
      const userEmail = req.user.claims.email;
      const isAdminUser = userEmail === 'ekletecka@gmail.com' || userEmail === 'dispatchthrive@gmail.com' || user?.role === 'admin';
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Skip credit check for admin users or users with full access
      if (!isAdminUser && !user.adminGrantedFullAccess && (user.contactCredits || 0) < totalCost) {
        return res.status(400).json({ 
          message: "Insufficient contact credits",
          required: totalCost,
          available: user?.contactCredits || 0
        });
      }

      // Purchase the contacts
      await storage.purchaseOwnerOperatorContacts(contactIds, userId);
      
      // Add purchased contacts to user's CRM as prospects
      const purchasedContacts = await storage.getOwnerOperatorContactsByIds(contactIds);
      const prospects = purchasedContacts.map((contact: any) => ({
        companyName: contact.legalName,
        contactName: contact.dbaName || contact.legalName,
        email: contact.emailAddress,
        phone: contact.telephone,
        address: `${contact.phyCity}, ${contact.phyState}`,
        city: contact.phyCity,
        state: contact.phyState,
        dotNumber: contact.dotNumber,
        leadSource: "Contact Marketplace",
        priority: "medium",
        status: "new"
      }));
      
      await storage.bulkCreateProspects(prospects);
      
      // Deduct credits for non-admin users without full access
      if (!isAdminUser && !user.adminGrantedFullAccess) {
        const newCreditBalance = (user.contactCredits || 0) - totalCost;
        await storage.updateUserContactCredits(userId, newCreditBalance);
      }
      
      // Record the purchase
      await storage.createContactPurchase({
        userId,
        contactCount: contactIds.length,
        totalAmount: totalCost.toString(),
        pricePerContact: "0.10",
        status: "completed"
      });

      res.json({ 
        success: true,
        purchasedCount: contactIds.length,
        totalCost
      });
    } catch (error) {
      console.error("Error purchasing contacts:", error);
      res.status(500).json({ message: "Failed to purchase contacts" });
    }
  });

  // Stripe subscription routes
  app.post('/api/create-subscription', isAuthenticated, async (req: any, res) => {
    try {
      const { plan } = req.body;
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      if (!user?.email) {
        return res.status(400).json({ message: 'User email required for subscription' });
      }

      // Create or get Stripe customer
      let stripeCustomerId = user.stripeCustomerId;
      if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || undefined,
        });
        stripeCustomerId = customer.id;
        await storage.updateUserStripeCustomer(userId, stripeCustomerId);
      }

      // Create subscription based on plan
      let priceId: string;
      switch (plan) {
        case 'operations':
          priceId = 'price_operations_monthly'; // You'll need to create this in Stripe
          break;
        case 'crm':
          priceId = 'price_crm_monthly'; // You'll need to create this in Stripe
          break;
        case 'complete':
          priceId = 'price_complete_monthly'; // You'll need to create this in Stripe
          break;
        default:
          return res.status(400).json({ message: 'Invalid plan selected' });
      }

      const subscription = await stripe.subscriptions.create({
        customer: stripeCustomerId,
        items: [{ price: priceId }],
        payment_behavior: 'default_incomplete',
        payment_settings: { save_default_payment_method: 'on_subscription' },
        expand: ['latest_invoice.payment_intent'],
      });

      const invoice = subscription.latest_invoice as any;
      const paymentIntent = invoice.payment_intent;

      res.json({
        subscriptionId: subscription.id,
        clientSecret: paymentIntent.client_secret,
      });
    } catch (error) {
      console.error('Error creating subscription:', error);
      res.status(500).json({ message: 'Failed to create subscription' });
    }
  });

  // Contact marketplace payment route
  app.post("/api/purchase-contacts", isAuthenticated, async (req: any, res) => {
    try {
      const { contactIds } = req.body;
      const amount = contactIds.length * 2; // $2 per contact

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        metadata: {
          contactIds: JSON.stringify(contactIds),
          userId: req.user.id,
        },
      });

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  // Stripe webhook handler
  app.post('/api/webhooks/stripe', async (req, res) => {
    const sig = req.headers['stripe-signature'] as string;
    
    try {
      const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET || '');
      
      switch (event.type) {
        case 'customer.subscription.created':
        case 'customer.subscription.updated':
          const subscription = event.data.object as any;
          // Update user subscription status based on subscription items
          // You'll implement this based on your price IDs
          break;
          
        case 'customer.subscription.deleted':
          const deletedSub = event.data.object as any;
          // Deactivate user subscriptions
          break;
          
        case 'payment_intent.succeeded':
          const paymentIntent = event.data.object as any;
          if (paymentIntent.metadata?.contactIds) {
            // Handle contact purchase completion
            const contactIds = JSON.parse(paymentIntent.metadata.contactIds);
            const userId = paymentIntent.metadata.userId;
            await storage.markContactsAsPurchased(userId, contactIds);
          }
          break;
      }
      
      res.json({ received: true });
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(400).send('Webhook error');
    }
  });

  // Contact form endpoint for chat widget with email notifications
  app.post("/api/contact", async (req, res) => {
    try {
      const { name, email, message, timestamp } = req.body;
      
      if (!message) {
        return res.status(400).json({ message: "Message is required" });
      }

      const contactInfo = {
        name: name || 'Anonymous',
        email: email || 'No email provided',
        message: message,
        timestamp: timestamp || new Date().toISOString()
      };

      // Always log to console for immediate visibility
      console.log(`\n🔔 === NEW SUPPORT MESSAGE ===`);
      console.log(`📅 Time: ${contactInfo.timestamp}`);
      console.log(`👤 Name: ${contactInfo.name}`);
      console.log(`📧 Email: ${contactInfo.email}`);
      console.log(`💬 Message: ${contactInfo.message}`);
      console.log(`=============================\n`);

      // Send brief email notification to admins
      try {
        const emailSubject = `New DispatchThrive Support Message`;
        const emailBody = `You have a new support message from ${contactInfo.name}. Check your server logs for details.`;

        // Send brief notification using available email service
        await sendAdminNotification(emailSubject, emailBody, contactInfo);
        console.log('✅ Brief email notification sent to admins');
        
      } catch (emailError) {
        console.error('❌ Failed to send email notification:', emailError);
        // Continue processing even if email fails
      }
      
      res.json({ 
        success: true, 
        message: "Message received and admins notified",
        timestamp: contactInfo.timestamp
      });
      
    } catch (error: any) {
      console.error("Contact processing error:", error);
      res.status(500).json({ message: "Failed to process contact: " + error.message });
    }
  });

  // Helper function to send brief admin notifications
  async function sendAdminNotification(subject: string, body: string, contactInfo: any) {
    // Try SendGrid first if available
    if (process.env.SENDGRID_API_KEY) {
      const sgMail = require('@sendgrid/mail');
      sgMail.setApiKey(process.env.SENDGRID_API_KEY);
      
      const adminEmails = ['ekletecka@gmail.com', 'dispatchthrive@gmail.com'];
      
      const msg = {
        to: adminEmails,
        from: 'ekletecka@gmail.com', // Use your verified email as sender
        subject: subject,
        text: body,
        html: body
      };
      
      await sgMail.send(msg);
      return;
    }
    
    // Fallback: Log notification attempt
    console.log(`📨 EMAIL NOTIFICATION (SendGrid not configured):`);
    console.log(`To: ekletecka@gmail.com, dispatchthrive@gmail.com`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${body}`);
    console.log(`💡 Configure SENDGRID_API_KEY in Secrets to enable actual email sending`);
  }

  // User search endpoint for admin
  app.get('/api/admin/users/search', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.id);
      
      // Only allow admin users to search
      if (currentUser?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { email } = req.query;
      if (!email) {
        return res.status(400).json({ message: "Email parameter is required" });
      }

      const user = await storage.getUserByEmail(email.toString());
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error: any) {
      console.error("Error searching user:", error);
      res.status(500).json({ message: "Failed to search user" });
    }
  });

  // Grant temporary access endpoint
  app.post('/api/admin/users/:userId/grant-trial', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.id);
      
      // Only allow admin users to grant access
      if (currentUser?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      const { accessType, days } = req.body;

      if (!accessType || typeof days !== 'number') {
        return res.status(400).json({ message: "Access type and days are required" });
      }

      // Calculate expiration date
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() + days);

      let updatedUser;
      
      if (accessType === 'operations') {
        updatedUser = await storage.grantTemporaryOperationsAccess(userId, expirationDate, currentUser.id);
      } else if (accessType === 'crm') {
        updatedUser = await storage.grantTemporaryCrmAccess(userId, expirationDate, currentUser.id);
      } else if (accessType === 'both') {
        await storage.grantTemporaryOperationsAccess(userId, expirationDate, currentUser.id);
        updatedUser = await storage.grantTemporaryCrmAccess(userId, expirationDate, currentUser.id);
      } else {
        return res.status(400).json({ message: "Invalid access type" });
      }

      res.json({
        message: `Granted ${accessType} access for ${days} days`,
        user: updatedUser
      });
    } catch (error: any) {
      console.error("Error granting trial access:", error);
      res.status(500).json({ message: "Failed to grant trial access" });
    }
  });

  // Grant credits endpoint
  app.post('/api/admin/users/:userId/grant-credits', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.id);
      
      // Only allow admin users to grant credits
      if (currentUser?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      const { credits } = req.body;

      if (typeof credits !== 'number' || credits <= 0) {
        return res.status(400).json({ message: "Valid credit amount is required" });
      }

      const updatedUser = await storage.addContactCredits(userId, credits);
      
      res.json({
        message: `Granted ${credits} credits`,
        user: updatedUser
      });
    } catch (error: any) {
      console.error("Error granting credits:", error);
      res.status(500).json({ message: "Failed to grant credits" });
    }
  });

  // Contact purchase endpoint
  app.post('/api/contacts/purchase', isAuthenticated, async (req: any, res) => {
    try {
      const { quantity, filters } = req.body;
      const userId = req.user.id;

      // Get current user credits
      const user = await storage.getUser(userId);
      if (!user || user.credits < quantity) {
        return res.status(400).json({ 
          message: `Insufficient credits. You need ${quantity} credits but have ${user?.credits || 0}.` 
        });
      }

      // Deduct credits
      await storage.updateUserCredits(userId, user.credits - quantity);

      // Get sample contacts (in production, this would get real contacts based on filters)
      const contacts = await storage.getSampleContacts();
      const purchasedContacts = contacts.slice(0, quantity).map(contact => ({
        ...contact,
        // In production, these would be real contact details
        actualPhone: `+1-${Math.floor(1000000000 + Math.random() * 9000000000)}`,
        actualEmail: `${contact.contactName.toLowerCase().replace(' ', '.')}@${contact.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
        address: `${Math.floor(Math.random() * 9999) + 1} ${['Main', 'Oak', 'First', 'Second', 'Park', 'Washington'][Math.floor(Math.random() * 6)]} St`
      }));

      res.json({ 
        success: true,
        contacts: purchasedContacts,
        message: `Successfully purchased ${quantity} contacts`
      });

    } catch (error) {
      console.error("Error purchasing contacts:", error);
      res.status(500).json({ message: "Failed to purchase contacts" });
    }
  });

  // Lead Generation Routes
  app.get("/api/lead-pages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const leadPages = await storage.getUserLeadPages(userId);
      res.json(leadPages);
    } catch (error) {
      console.error("Error fetching lead pages:", error);
      res.status(500).json({ message: "Failed to fetch lead pages" });
    }
  });

  app.post("/api/lead-pages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const leadPageData = {
        ...req.body,
        userId,
      };
      const leadPage = await storage.createLeadPage(leadPageData);
      res.status(201).json(leadPage);
    } catch (error) {
      console.error("Error creating lead page:", error);
      if (error.message && error.message.includes("duplicate key value")) {
        res.status(400).json({ message: "This custom URL is already taken. Please choose a different one." });
      } else {
        res.status(500).json({ message: "Failed to create lead page" });
      }
    }
  });

  app.patch("/api/lead-pages/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const leadPageId = req.params.id;
      const updates = req.body;
      
      // Verify ownership
      const existingPage = await storage.getLeadPageById(leadPageId);
      if (!existingPage || existingPage.userId !== userId) {
        return res.status(404).json({ message: "Lead page not found" });
      }

      const updatedPage = await storage.updateLeadPage(leadPageId, updates);
      res.json(updatedPage);
    } catch (error) {
      console.error("Error updating lead page:", error);
      res.status(500).json({ message: "Failed to update lead page" });
    }
  });

  // Public route for lead capture
  app.get("/api/lead-pages/:customUrl", async (req, res) => {
    try {
      const customUrl = req.params.customUrl;
      const leadPage = await storage.getLeadPageByUrl(customUrl);
      
      if (!leadPage || !leadPage.isActive) {
        return res.status(404).json({ message: "Lead page not found" });
      }

      res.json(leadPage);
    } catch (error) {
      console.error("Error fetching lead page:", error);
      res.status(500).json({ message: "Failed to fetch lead page" });
    }
  });

  app.post("/api/lead-pages/:customUrl/submit", async (req, res) => {
    try {
      const customUrl = req.params.customUrl;
      const leadPage = await storage.getLeadPageByUrl(customUrl);
      
      if (!leadPage || !leadPage.isActive) {
        return res.status(404).json({ message: "Lead page not found" });
      }

      const submissionData = {
        ...req.body,
        leadPageId: leadPage.id,
      };

      const submission = await storage.createLeadSubmission(submissionData);
      res.status(201).json(submission);
    } catch (error) {
      console.error("Error creating lead submission:", error);
      res.status(500).json({ message: "Failed to submit lead" });
    }
  });

  app.delete("/api/lead-pages/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const leadPageId = req.params.id;
      
      // Verify ownership
      const existingPage = await storage.getLeadPageById(leadPageId);
      if (!existingPage || existingPage.userId !== userId) {
        return res.status(404).json({ message: "Lead page not found" });
      }

      await storage.deleteLeadPage(leadPageId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting lead page:", error);
      res.status(500).json({ message: "Failed to delete lead page" });
    }
  });

  app.get("/api/lead-submissions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const submissions = await storage.getUserLeadSubmissions(userId);
      res.json(submissions);
    } catch (error) {
      console.error("Error fetching lead submissions:", error);
      res.status(500).json({ message: "Failed to fetch lead submissions" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
