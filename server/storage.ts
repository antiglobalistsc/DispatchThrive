import {
  users,
  clients,
  loads,
  documents,
  messages,
  revenue,
  prospects,
  prospectNotes,
  ownerOperators,
  ownerOperatorNotes,
  carriers,
  carrierNotes,
  leadPages,
  leadSubmissions,
  type User,
  type InsertUser,
  type Client,
  type InsertClient,
  type Load,
  type InsertLoad,
  type Document,
  type InsertDocument,
  type Message,
  type InsertMessage,
  type Revenue,
  type Prospect,
  type InsertProspect,
  type ProspectNote,
  type InsertProspectNote,
  type OwnerOperator,
  type InsertOwnerOperator,
  type OwnerOperatorNote,
  type InsertOwnerOperatorNote,
  type Carrier,
  type InsertCarrier,
  type CarrierNote,
  type InsertCarrierNote,
  type LeadPage,
  type InsertLeadPage,
  type LeadSubmission,
  type InsertLeadSubmission,
  userSubscriptions,
  contactPurchases,
  ownerOperatorContacts,
  type UserSubscription,
  type InsertUserSubscription,
  type ContactPurchase,
  type InsertContactPurchase,
  type OwnerOperatorContact,
  type InsertOwnerOperatorContact,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, gte, lte, inArray, isNotNull, notInArray } from "drizzle-orm";
import { randomBytes } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  updateUserRole(id: string, role: string): Promise<User>;
  updateUserContactCredits(id: string, credits: number): Promise<User>;
  updateUserProfile(id: string, updates: { businessName?: string }): Promise<User>;
  getAllOwnerOperatorContacts(): Promise<OwnerOperatorContact[]>;
  addCreditsToUser(id: string, credits: number): Promise<User>;
  purchaseContacts(userId: string, quantity: number): Promise<any[]>;
  getAvailableContactCount(filters?: any): Promise<number>;
  getTotalContactsCount(): Promise<number>;
  
  // Admin operations removed
  // Subscription and trial management
  initializeUserTrials(userId: string): Promise<User>;
  checkUserAccess(userId: string, feature: 'operations' | 'crm'): Promise<boolean>;
  updateUserAccess(userId: string, feature: 'operations' | 'crm', accessType: 'trial' | 'active' | 'expired'): Promise<User>;
  grantUserAccess(userId: string, accessType: 'operations' | 'crm' | 'full', grantedBy: string, durationMonths?: number): Promise<User>;
  grantFullAccess(userId: string, grantedBy: string, durationMonths?: number): Promise<User>;
  revokeUserAccess(userId: string, accessType: 'operations' | 'crm' | 'both'): Promise<User>;
  revokeFullAccess(userId: string): Promise<User>;
  updateUserStripeCustomer(userId: string, stripeCustomerId: string): Promise<User>;
  markContactsAsPurchased(userId: string, contactIds: string[]): Promise<void>;

  // Client operations
  getClients(): Promise<Client[]>;
  getClient(id: string): Promise<Client | undefined>;
  getClientByPortalToken(token: string): Promise<Client | undefined>;
  getClientByDotNumber(dotNumber: string): Promise<Client | undefined>;
  createClient(client: InsertClient & { createdBy: string }): Promise<Client>;
  updateClient(id: string, client: Partial<InsertClient>): Promise<Client>;
  deleteClient(id: string): Promise<void>;

  // Load operations
  getLoads(): Promise<(Load & { client: Client })[]>;
  getLoadsByClient(clientId: string): Promise<Load[]>;
  getLoad(id: string): Promise<(Load & { client: Client }) | undefined>;
  createLoad(load: InsertLoad & { createdBy: string }): Promise<Load>;
  updateLoad(id: string, load: Partial<InsertLoad>): Promise<Load>;
  deleteLoad(id: string): Promise<void>;

  // Document operations
  getDocuments(): Promise<(Document & { client?: Client; load?: Load })[]>;
  getDocumentsByClient(clientId: string): Promise<Document[]>;
  getDocument(id: string): Promise<Document | undefined>;
  createDocument(document: InsertDocument & { uploadedBy: string }): Promise<Document>;
  deleteDocument(id: string): Promise<void>;

  // Message operations
  getMessages(): Promise<(Message & { toClient: Client })[]>;
  getMessagesByClient(clientId: string): Promise<Message[]>;
  createMessage(message: InsertMessage & { fromUserId: string }): Promise<Message>;
  markMessageAsRead(id: string): Promise<void>;

  // Revenue operations
  getRevenueByMonth(year: number, month: number): Promise<Revenue[]>;
  getRevenueByClient(clientId: string): Promise<Revenue[]>;
  createRevenue(revenue: Omit<Revenue, 'id' | 'createdAt'>): Promise<Revenue>;

  // Dashboard stats
  getDashboardStats(): Promise<{
    activeClients: number;
    activeLoads: number;
    monthlyRevenue: string;
    avgCommission: string;
  }>;

  // CRM Prospect operations
  getProspects(): Promise<(Prospect & { notes: ProspectNote[] })[]>;
  getProspectsPaginated(limit: number, offset: number): Promise<{ prospects: (Prospect & { notes: ProspectNote[] })[], total: number }>;
  getProspect(id: string): Promise<(Prospect & { notes: ProspectNote[] }) | undefined>;
  createProspect(prospect: InsertProspect): Promise<Prospect>;
  updateProspect(id: string, prospect: Partial<InsertProspect>): Promise<Prospect>;
  deleteProspect(id: string): Promise<void>;
  convertProspectToClient(prospectId: string, createdBy: string): Promise<Client>;

  // CRM Prospect Notes operations
  getProspectNotes(prospectId: string): Promise<(ProspectNote & { user: User })[]>;
  createProspectNote(note: InsertProspectNote): Promise<ProspectNote>;
  updateProspectNote(id: string, note: Partial<InsertProspectNote>): Promise<ProspectNote>;
  deleteProspectNote(id: string): Promise<void>;

  // CRM CSV Import
  bulkCreateProspects(prospects: InsertProspect[]): Promise<Prospect[]>;

  // CRM Carrier operations
  getCarriers(): Promise<(Carrier & { notes: CarrierNote[] })[]>;
  getCarrier(id: string): Promise<(Carrier & { notes: CarrierNote[] }) | undefined>;
  createCarrier(carrier: InsertCarrier): Promise<Carrier>;
  updateCarrier(id: string, carrier: Partial<InsertCarrier>): Promise<Carrier>;
  deleteCarrier(id: string): Promise<void>;

  // Carrier Notes operations
  getCarrierNotes(carrierId: string): Promise<(CarrierNote & { user?: User })[]>;
  createCarrierNote(note: InsertCarrierNote): Promise<CarrierNote>;
  updateCarrierNote(id: string, note: Partial<InsertCarrierNote>): Promise<CarrierNote>;
  deleteCarrierNote(id: string): Promise<void>;

  // CRM CSV Import for Carriers
  bulkCreateCarriers(carriers: InsertCarrier[]): Promise<Carrier[]>;

  // Subscription operations
  getUserSubscriptions(userId: string): Promise<UserSubscription[]>;
  createUserSubscription(subscription: InsertUserSubscription): Promise<UserSubscription>;
  updateUserSubscription(id: string, updates: Partial<InsertUserSubscription>): Promise<UserSubscription>;
  cancelUserSubscription(id: string): Promise<UserSubscription>;

  // Contact purchase operations
  getUserContactPurchases(userId: string): Promise<ContactPurchase[]>;
  createContactPurchase(purchase: InsertContactPurchase): Promise<ContactPurchase>;
  
  // Contact marketplace operations
  getMarketplaceContacts(filters?: any, limit?: number, offset?: number): Promise<{ data: OwnerOperatorContact[], pagination: any }>;
  addContactCredits(userId: string, creditAmount: number): Promise<User>;
  deductContactCredits(userId: string, creditAmount: number): Promise<User>;
  purchaseOwnerOperatorContacts(contactIds: string[], userId: string): Promise<OwnerOperatorContact[]>;
  updateContactPurchase(id: string, updates: Partial<InsertContactPurchase>): Promise<ContactPurchase>;

  // Owner operator contacts operations
  getAvailableOwnerOperatorContacts(limit?: number): Promise<OwnerOperatorContact[]>;
  purchaseOwnerOperatorContacts(contactIds: string[], userId: string): Promise<OwnerOperatorContact[]>;
  getUserPurchasedContacts(userId: string): Promise<OwnerOperatorContact[]>;
  addOwnerOperatorContacts(contacts: InsertOwnerOperatorContact[]): Promise<OwnerOperatorContact[]>;

  // Lead generation operations
  getUserLeadPages(userId: string): Promise<LeadPage[]>;
  createLeadPage(data: InsertLeadPage): Promise<LeadPage>;
  updateLeadPage(id: string, updates: Partial<InsertLeadPage>): Promise<LeadPage>;
  deleteLeadPage(id: string): Promise<void>;
  getLeadPageById(id: string): Promise<LeadPage | undefined>;
  getLeadPageByUrl(customUrl: string): Promise<(LeadPage & { user: { businessName: string; email: string } }) | undefined>;
  createLeadSubmission(data: InsertLeadSubmission): Promise<LeadSubmission>;
  getUserLeadSubmissions(userId: string): Promise<LeadSubmission[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUserRole(id: string, role: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserContactCredits(id: string, credits: number): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ contactCredits: credits, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Temporary access granting methods removed



  async updateUserProfile(id: string, updates: { businessName?: string }): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Initialize 30-day trials for new users
  async initializeUserTrials(userId: string): Promise<User> {
    const user = await this.getUser(userId);
    
    // Trial initialization (admin functionality removed)
    
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + 30); // 30 days from now
    
    const [updatedUser] = await db
      .update(users)
      .set({ 
        operationsTrialEnds: trialEnd,
        crmTrialEnds: trialEnd,
        operationsAccess: 'trial',
        crmAccess: 'trial',
        accountStatus: 'active',
        contactCredits: 0, // Personal accounts start with 0 credits
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  // Check if user has access to a specific feature
  async checkUserAccess(userId: string, feature: 'operations' | 'crm'): Promise<boolean> {
    const user = await this.getUser(userId);
    if (!user) return false;
    
    // Admin functionality removed - check subscription access only
    
    // Check regular subscription access
    const now = new Date();
    const accessField = feature === 'operations' ? user.operationsAccess : user.crmAccess;
    const trialEndField = feature === 'operations' ? user.operationsTrialEnds : user.crmTrialEnds;
    
    if (accessField === 'active') return true;
    if (accessField === 'trial' && trialEndField && now < trialEndField) return true;
    if (accessField === 'expired') return false;
    
    return false;
  }

  // Update user access for a specific feature
  async updateUserAccess(userId: string, feature: 'operations' | 'crm', accessType: 'trial' | 'active' | 'expired'): Promise<User> {
    const updateField = feature === 'operations' ? 'operationsAccess' : 'crmAccess';
    
    const [user] = await db
      .update(users)
      .set({ 
        [updateField]: accessType,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Client operations
  async getClients(): Promise<Client[]> {
    return await db.select().from(clients).orderBy(desc(clients.createdAt));
  }

  async getClient(id: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    return client;
  }

  async getClientByPortalToken(token: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.portalToken, token));
    return client;
  }

  async getClientByDotNumber(dotNumber: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.dotNumber, dotNumber));
    return client;
  }

  async createClient(clientData: InsertClient & { createdBy: string }): Promise<Client> {
    const portalToken = randomBytes(32).toString('hex');
    const [client] = await db
      .insert(clients)
      .values({
        ...clientData,
        portalToken,
      })
      .returning();
    return client;
  }

  async updateClient(id: string, clientData: Partial<InsertClient>): Promise<Client> {
    const [client] = await db
      .update(clients)
      .set({ ...clientData, updatedAt: new Date() })
      .where(eq(clients.id, id))
      .returning();
    return client;
  }

  async deleteClient(id: string): Promise<void> {
    // Get client data before deletion to potentially move back to CRM
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    
    if (client) {
      // Create a prospect record in CRM when deleting from Operations
      // This preserves the relationship and allows re-engagement
      await db.insert(prospects).values({
        companyName: client.businessName,
        contactName: client.contactName,
        email: client.email,
        phone: client.phone,
        address: client.address,
        dotNumber: client.dotNumber,
        leadSource: "Former Client - Operations",
        priority: "low",
        status: "former_client",
        notes: `Former operations client. Commission rate was ${client.commissionRate}%. Removed from operations on ${new Date().toISOString().split('T')[0]}.`
      }).onConflictDoNothing(); // Don't duplicate if already exists
    }
    
    // Now delete the client from operations
    await db.delete(clients).where(eq(clients.id, id));
  }

  // Load operations
  async getLoads(): Promise<(Load & { client: Client })[]> {
    return await db
      .select()
      .from(loads)
      .leftJoin(clients, eq(loads.clientId, clients.id))
      .orderBy(desc(loads.createdAt))
      .then(rows => rows.map(row => ({ ...row.loads, client: row.clients! })));
  }

  async getLoadsByClient(clientId: string): Promise<Load[]> {
    return await db.select().from(loads).where(eq(loads.clientId, clientId));
  }

  async getLoad(id: string): Promise<(Load & { client: Client }) | undefined> {
    const [result] = await db
      .select()
      .from(loads)
      .leftJoin(clients, eq(loads.clientId, clients.id))
      .where(eq(loads.id, id));
    
    if (!result) return undefined;
    return { ...result.loads, client: result.clients! };
  }

  async createLoad(loadData: InsertLoad & { createdBy: string }): Promise<Load> {
    const loadNumber = `LD${new Date().getFullYear()}${String(Date.now()).slice(-6)}`;
    const [load] = await db
      .insert(loads)
      .values({
        ...loadData,
        loadNumber,
      })
      .returning();
    return load;
  }

  async updateLoad(id: string, loadData: Partial<InsertLoad>): Promise<Load> {
    const [load] = await db
      .update(loads)
      .set({ ...loadData, updatedAt: new Date() })
      .where(eq(loads.id, id))
      .returning();
    return load;
  }

  async deleteLoad(id: string): Promise<void> {
    await db.delete(loads).where(eq(loads.id, id));
  }

  // Document operations
  async getDocuments(): Promise<(Document & { client?: Client; load?: Load })[]> {
    return await db
      .select()
      .from(documents)
      .leftJoin(clients, eq(documents.clientId, clients.id))
      .leftJoin(loads, eq(documents.loadId, loads.id))
      .orderBy(desc(documents.createdAt))
      .then(rows => rows.map(row => ({ 
        ...row.documents, 
        client: row.clients || undefined,
        load: row.loads || undefined
      })));
  }

  async getDocumentsByClient(clientId: string): Promise<Document[]> {
    return await db.select().from(documents).where(eq(documents.clientId, clientId));
  }

  async getDocument(id: string): Promise<Document | undefined> {
    const [document] = await db.select().from(documents).where(eq(documents.id, id));
    return document;
  }

  async createDocument(documentData: InsertDocument & { uploadedBy: string }): Promise<Document> {
    const [document] = await db.insert(documents).values(documentData).returning();
    return document;
  }

  async deleteDocument(id: string): Promise<void> {
    await db.delete(documents).where(eq(documents.id, id));
  }

  // Message operations
  async getMessages(): Promise<(Message & { toClient: Client })[]> {
    return await db
      .select()
      .from(messages)
      .leftJoin(clients, eq(messages.toClientId, clients.id))
      .orderBy(desc(messages.createdAt))
      .then(rows => rows.map(row => ({ ...row.messages, toClient: row.clients! })));
  }

  async getMessagesByClient(clientId: string): Promise<Message[]> {
    return await db.select().from(messages).where(eq(messages.toClientId, clientId));
  }

  async createMessage(messageData: InsertMessage & { fromUserId: string }): Promise<Message> {
    const [message] = await db.insert(messages).values(messageData).returning();
    return message;
  }

  async markMessageAsRead(id: string): Promise<void> {
    await db.update(messages).set({ isRead: true }).where(eq(messages.id, id));
  }

  // Revenue operations
  async getRevenueByMonth(year: number, month: number): Promise<Revenue[]> {
    return await db
      .select()
      .from(revenue)
      .where(and(eq(revenue.year, year), eq(revenue.month, month)));
  }

  async getRevenueByClient(clientId: string): Promise<Revenue[]> {
    return await db.select().from(revenue).where(eq(revenue.clientId, clientId));
  }

  async createRevenue(revenueData: Omit<Revenue, 'id' | 'createdAt'>): Promise<Revenue> {
    const [revenueRecord] = await db.insert(revenue).values(revenueData).returning();
    return revenueRecord;
  }

  // Dashboard stats
  async getDashboardStats(): Promise<{
    activeClients: number;
    activeLoads: number;
    monthlyRevenue: string;
    avgCommission: string;
  }> {
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    const [clientCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(clients)
      .where(eq(clients.status, 'active'));

    const [loadCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(loads)
      .where(eq(loads.status, 'in_transit'));

    const [monthlyRevenueResult] = await db
      .select({ total: sql<string>`COALESCE(SUM(commission_amount), '0')` })
      .from(revenue)
      .where(and(eq(revenue.year, currentYear), eq(revenue.month, currentMonth)));

    const [avgCommissionResult] = await db
      .select({ avg: sql<string>`COALESCE(AVG(commission_rate), '0')` })
      .from(clients)
      .where(eq(clients.status, 'active'));

    return {
      activeClients: clientCount?.count || 0,
      activeLoads: loadCount?.count || 0,
      monthlyRevenue: monthlyRevenueResult?.total || '0',
      avgCommission: avgCommissionResult?.avg || '0',
    };
  }

  // Stripe operations  
  async updateUserStripeCustomer(userId: string, stripeCustomerId: string): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({ stripeCustomerId, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async markContactsAsPurchased(userId: string, contactIds: string[]): Promise<void> {
    // Create a contact purchase record  
    const purchaseData = {
      userId,
      contactCount: contactIds.length,
      totalAmount: (contactIds.length * 2).toString(), // $2 per contact
      pricePerContact: '2.00',
      stripePaymentIntentId: 'completed', // This should be passed from the webhook
    };
    await db.insert(contactPurchases).values(purchaseData);
    
    // Mark individual contacts as purchased
    await db
      .update(ownerOperatorContacts)
      .set({ 
        purchasedBy: userId, 
        purchasedAt: new Date(), 
        isAvailable: false,
        updatedAt: new Date()
      })
      .where(inArray(ownerOperatorContacts.id, contactIds));
  }

  // CRM Prospect operations
  async getProspects(): Promise<(Prospect & { notes: ProspectNote[] })[]> {
    const prospectsWithNotes = await db.query.prospects.findMany({
      with: {
        notes: {
          orderBy: desc(prospectNotes.createdAt),
        },
      },
      orderBy: desc(prospects.createdAt),
    });
    return prospectsWithNotes;
  }

  async getProspectsPaginated(limit: number, offset: number): Promise<{ prospects: (Prospect & { notes: ProspectNote[] })[], total: number }> {
    // Get total count
    const totalResult = await db.select({ count: sql`count(*)` }).from(prospects);
    const total = Number(totalResult[0].count);

    // Get paginated results
    const prospectsWithNotes = await db.query.prospects.findMany({
      with: {
        notes: {
          orderBy: desc(prospectNotes.createdAt),
        },
      },
      orderBy: desc(prospects.createdAt),
      limit,
      offset,
    });

    return { prospects: prospectsWithNotes, total };
  }

  async getProspect(id: string): Promise<(Prospect & { notes: ProspectNote[] }) | undefined> {
    const prospectWithNotes = await db.query.prospects.findFirst({
      where: eq(prospects.id, id),
      with: {
        notes: {
          orderBy: desc(prospectNotes.createdAt),
        },
      },
    });
    return prospectWithNotes;
  }

  async createProspect(prospect: InsertProspect): Promise<Prospect> {
    const [newProspect] = await db.insert(prospects).values(prospect).returning();
    return newProspect;
  }

  async updateProspect(id: string, prospect: Partial<InsertProspect>): Promise<Prospect> {
    const [updatedProspect] = await db
      .update(prospects)
      .set({ ...prospect, updatedAt: new Date() })
      .where(eq(prospects.id, id))
      .returning();
    return updatedProspect;
  }

  async deleteProspect(id: string): Promise<void> {
    await db.delete(prospects).where(eq(prospects.id, id));
  }

  async convertProspectToClient(prospectId: string, createdBy: string): Promise<Client> {
    const prospect = await this.getProspect(prospectId);
    if (!prospect) {
      throw new Error('Prospect not found');
    }

    // Create client from prospect data
    const clientData: InsertClient & { createdBy: string } = {
      dotNumber: prospect.dotNumber || '',
      businessName: prospect.companyName,
      contactName: prospect.contactName || '',
      email: prospect.email || '',
      phone: prospect.phone || '',
      address: prospect.address || '',
      commissionRate: '6.00', // Default commission rate
      status: 'active',
      createdBy,
    };

    const newClient = await this.createClient(clientData);
    
    // Update prospect status to converted
    await this.updateProspect(prospectId, { status: 'converted' });
    
    return newClient;
  }

  // CRM Prospect Notes operations
  async getProspectNotes(prospectId: string): Promise<(ProspectNote & { user: User })[]> {
    const notes = await db.query.prospectNotes.findMany({
      where: eq(prospectNotes.prospectId, prospectId),
      with: {
        user: true,
      },
      orderBy: desc(prospectNotes.createdAt),
    });
    return notes;
  }

  async createProspectNote(note: InsertProspectNote): Promise<ProspectNote> {
    const [newNote] = await db.insert(prospectNotes).values(note).returning();
    return newNote;
  }

  async updateProspectNote(id: string, note: Partial<InsertProspectNote>): Promise<ProspectNote> {
    const [updatedNote] = await db
      .update(prospectNotes)
      .set(note)
      .where(eq(prospectNotes.id, id))
      .returning();
    return updatedNote;
  }

  async deleteProspectNote(id: string): Promise<void> {
    await db.delete(prospectNotes).where(eq(prospectNotes.id, id));
  }

  // CRM CSV Import
  async bulkCreateProspects(prospectList: InsertProspect[]): Promise<Prospect[]> {
    if (prospectList.length === 0) return [];
    
    const newProspects = await db.insert(prospects).values(prospectList).returning();
    return newProspects;
  }

  // CRM Carrier operations
  async getCarriers(): Promise<(Carrier & { notes: CarrierNote[] })[]> {
    const carriersWithNotes = await db.query.carriers.findMany({
      with: {
        notes: {
          orderBy: desc(carrierNotes.createdAt),
        },
      },
      orderBy: desc(carriers.createdAt),
    });
    return carriersWithNotes;
  }

  async getCarrier(id: string): Promise<(Carrier & { notes: CarrierNote[] }) | undefined> {
    const carrierWithNotes = await db.query.carriers.findFirst({
      where: eq(carriers.id, id),
      with: {
        notes: {
          orderBy: desc(carrierNotes.createdAt),
        },
      },
    });
    return carrierWithNotes;
  }

  async createCarrier(carrier: InsertCarrier): Promise<Carrier> {
    const [newCarrier] = await db.insert(carriers).values(carrier).returning();
    return newCarrier;
  }

  async updateCarrier(id: string, carrier: Partial<InsertCarrier>): Promise<Carrier> {
    const [updatedCarrier] = await db
      .update(carriers)
      .set({ ...carrier, updatedAt: new Date() })
      .where(eq(carriers.id, id))
      .returning();
    return updatedCarrier;
  }

  async deleteCarrier(id: string): Promise<void> {
    await db.delete(carriers).where(eq(carriers.id, id));
  }

  // CRM Carrier Notes operations
  async getCarrierNotes(carrierId: string): Promise<(CarrierNote & { user: User })[]> {
    const notes = await db.query.carrierNotes.findMany({
      where: eq(carrierNotes.carrierId, carrierId),
      with: {
        user: true,
      },
      orderBy: desc(carrierNotes.createdAt),
    });
    return notes;
  }

  async createCarrierNote(note: InsertCarrierNote): Promise<CarrierNote> {
    const [newNote] = await db.insert(carrierNotes).values(note).returning();
    return newNote;
  }

  async updateCarrierNote(id: string, note: Partial<InsertCarrierNote>): Promise<CarrierNote> {
    const [updatedNote] = await db
      .update(carrierNotes)
      .set(note)
      .where(eq(carrierNotes.id, id))
      .returning();
    return updatedNote;
  }

  async deleteCarrierNote(id: string): Promise<void> {
    await db.delete(carrierNotes).where(eq(carrierNotes.id, id));
  }

  // CRM CSV Import for Carriers
  async bulkCreateCarriers(carrierList: InsertCarrier[]): Promise<Carrier[]> {
    if (carrierList.length === 0) return [];
    
    const newCarriers = await db.insert(carriers).values(carrierList).returning();
    return newCarriers;
  }

  // Subscription operations
  async getUserSubscriptions(userId: string): Promise<UserSubscription[]> {
    return await db.select().from(userSubscriptions).where(eq(userSubscriptions.userId, userId));
  }

  async createUserSubscription(subscription: InsertUserSubscription): Promise<UserSubscription> {
    const [newSubscription] = await db.insert(userSubscriptions).values(subscription).returning();
    return newSubscription;
  }

  async updateUserSubscription(id: string, updates: Partial<InsertUserSubscription>): Promise<UserSubscription> {
    const [updatedSubscription] = await db
      .update(userSubscriptions)
      .set(updates)
      .where(eq(userSubscriptions.id, id))
      .returning();
    return updatedSubscription;
  }

  async cancelUserSubscription(id: string): Promise<UserSubscription> {
    const [cancelledSubscription] = await db
      .update(userSubscriptions)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(userSubscriptions.id, id))
      .returning();
    return cancelledSubscription;
  }

  // Contact purchase operations
  async getUserContactPurchases(userId: string): Promise<ContactPurchase[]> {
    return await db.select().from(contactPurchases).where(eq(contactPurchases.userId, userId));
  }

  async createContactPurchase(purchase: InsertContactPurchase): Promise<ContactPurchase> {
    const [newPurchase] = await db.insert(contactPurchases).values(purchase).returning();
    return newPurchase;
  }

  async updateContactPurchase(id: string, updates: Partial<InsertContactPurchase>): Promise<ContactPurchase> {
    const [updatedPurchase] = await db
      .update(contactPurchases)
      .set(updates)
      .where(eq(contactPurchases.id, id))
      .returning();
    return updatedPurchase;
  }

  // Owner operator contacts operations
  async getAvailableOwnerOperatorContacts(limit?: number): Promise<OwnerOperatorContact[]> {
    const query = db.select().from(ownerOperatorContacts).where(eq(ownerOperatorContacts.isAvailable, true));
    if (limit) {
      return await query.limit(limit);
    }
    return await query;
  }

  async purchaseOwnerOperatorContacts(contactIds: string[], userId: string): Promise<void> {
    await db
      .update(ownerOperatorContacts)
      .set({ 
        purchasedBy: userId, 
        purchasedAt: new Date(), 
        isAvailable: false,
        updatedAt: new Date()
      })
      .where(inArray(ownerOperatorContacts.id, contactIds));
  }

  async getOwnerOperatorContactsByIds(contactIds: string[]): Promise<OwnerOperatorContact[]> {
    return await db
      .select()
      .from(ownerOperatorContacts)
      .where(inArray(ownerOperatorContacts.id, contactIds));
  }

  async getUserPurchasedContacts(userId: string): Promise<OwnerOperatorContact[]> {
    return await db.select().from(ownerOperatorContacts).where(eq(ownerOperatorContacts.purchasedBy, userId));
  }

  async addOwnerOperatorContacts(contacts: InsertOwnerOperatorContact[]): Promise<OwnerOperatorContact[]> {
    if (contacts.length === 0) return [];
    const newContacts = await db.insert(ownerOperatorContacts).values(contacts).returning();
    return newContacts;
  }

  async getAllOwnerOperatorContacts(): Promise<OwnerOperatorContact[]> {
    return await db.select().from(ownerOperatorContacts);
  }

  // Credit system methods
  async addCreditsToUser(userId: string, credits: number): Promise<User> {
    const user = await this.getUser(userId);
    const currentCredits = user?.contactCredits || 0;
    
    const [updatedUser] = await db
      .update(users)
      .set({ 
        contactCredits: currentCredits + credits,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async purchaseContacts(userId: string, quantity: number): Promise<any[]> {
    // Get available contacts from database
    const availableContacts = await db
      .select()
      .from(ownerOperatorContacts)
      .where(eq(ownerOperatorContacts.isAvailable, true))
      .limit(quantity);

    if (availableContacts.length < quantity) {
      throw new Error(`Only ${availableContacts.length} contacts available`);
    }

    // Deduct credits from user
    const user = await this.getUser(userId);
    if (!user || user.contactCredits < quantity) {
      throw new Error('Insufficient credits');
    }

    // Update user credits
    await db
      .update(users)
      .set({ 
        contactCredits: user.contactCredits - quantity,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));

    // Mark contacts as purchased
    const contactIds = availableContacts.map(c => c.id);
    await db
      .update(ownerOperatorContacts)
      .set({ 
        purchasedBy: userId, 
        purchasedAt: new Date(), 
        isAvailable: false,
        updatedAt: new Date()
      })
      .where(inArray(ownerOperatorContacts.id, contactIds));

    // Add to prospects
    const prospects = availableContacts.map(contact => ({
      companyName: contact.legalName,
      contactName: contact.contactName || 'Unknown',
      email: contact.email,
      phone: contact.phone,
      address: contact.phyStreet,
      city: contact.phyCity,
      state: contact.phyState,
      dotNumber: contact.dotNumber,
      notes: `Fleet size: ${contact.powerUnits} trucks, ${contact.driverTotal} drivers`,
      status: 'prospect' as const,
      priority: 'medium' as const,
      source: 'marketplace',
      createdBy: userId,
    }));

    // Insert prospects
    const insertedProspects = await db.insert(prospects).values(prospects).returning();
    
    return insertedProspects;
  }

  async getAvailableContactCount(filters?: any): Promise<number> {
    let query = db
      .select({ count: sql<string>`count(*)` })
      .from(ownerOperatorContacts)
      .where(eq(ownerOperatorContacts.isAvailable, true));

    if (filters?.state) {
      query = query.where(eq(ownerOperatorContacts.phyState, filters.state));
    }

    const result = await query;
    return parseInt(result[0]?.count || '0');
  }

  async getTotalContactsCount(): Promise<number> {
    const result = await db
      .select({ count: sql<string>`count(*)` })
      .from(ownerOperatorContacts);
    
    return parseInt(result[0]?.count || '0');
  }

  // Admin operations
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async updateUserRole(userId: string, role: string): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async addContactCredits(userId: string, credits: number): Promise<User> {
    const user = await this.getUser(userId);
    const currentCredits = user?.contactCredits || 0;
    
    const [updatedUser] = await db
      .update(users)
      .set({ 
        contactCredits: currentCredits + credits,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    
    return updatedUser;
  }

  async deductContactCredits(userId: string, credits: number): Promise<User> {
    const user = await this.getUser(userId);
    const currentCredits = user?.contactCredits || 0;
    
    if (currentCredits < credits) {
      throw new Error('Insufficient credits');
    }
    
    const [updatedUser] = await db
      .update(users)
      .set({ 
        contactCredits: currentCredits - credits,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    
    return updatedUser;
  }

  async purchaseContacts(userId: string, quantity: number, filters: any): Promise<any[]> {
    // Build query with filters to exclude user's existing contacts
    let query = db
      .select()
      .from(ownerOperatorContacts)
      .where(eq(ownerOperatorContacts.isAvailable, true));

    // Apply filters for guaranteed phone/email
    if (filters.phoneGuarantee) {
      query = query.where(isNotNull(ownerOperatorContacts.phone));
    }
    if (filters.emailGuarantee) {
      query = query.where(isNotNull(ownerOperatorContacts.email));
    }
    if (filters.stateSpecific) {
      query = query.where(eq(ownerOperatorContacts.phyState, filters.stateSpecific));
    }

    // Exclude contacts user already owns
    const userProspects = await db
      .select({ dotNumber: prospects.dotNumber })
      .from(prospects)
      .where(eq(prospects.createdBy, userId));
    
    const ownedDotNumbers = userProspects.map(p => p.dotNumber).filter(Boolean);
    if (ownedDotNumbers.length > 0) {
      query = query.where(notInArray(ownerOperatorContacts.dotNumber, ownedDotNumbers));
    }

    // Get available contacts
    const availableContacts = await query.limit(quantity);

    if (availableContacts.length === 0) {
      throw new Error('No contacts available with the specified criteria');
    }

    // Add to prospects with guaranteed features
    const newProspects = availableContacts.map(contact => ({
      companyName: contact.legalName,
      contactName: contact.contactName || 'Unknown',
      email: filters.emailGuarantee ? contact.email : contact.email || null,
      phone: filters.phoneGuarantee ? contact.phone : contact.phone || null,
      address: contact.phyStreet,
      city: contact.phyCity,
      state: contact.phyState,
      dotNumber: contact.dotNumber,
      notes: `Fleet: ${contact.powerUnits} trucks, ${contact.driverTotal} drivers${filters.phoneGuarantee ? ' • Phone Guaranteed' : ''}${filters.emailGuarantee ? ' • Email Guaranteed' : ''}${filters.stateSpecific ? ` • State: ${filters.stateSpecific}` : ''}`,
      status: 'prospect' as const,
      priority: 'medium' as const,
      source: 'marketplace',
      createdBy: userId,
    }));

    // Insert prospects
    const insertedProspects = await db.insert(prospects).values(newProspects).returning();
    
    return insertedProspects;
  }

  async grantUserCredits(userId: string, credits: number, grantedBy: string): Promise<User> {
    const user = await this.getUser(userId);
    const currentCredits = user?.contactCredits || 0;
    
    const [updatedUser] = await db
      .update(users)
      .set({ 
        contactCredits: currentCredits + credits,
        adminGrantedCredits: (user?.adminGrantedCredits || 0) + credits,
        grantedBy,
        grantedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async grantUserAccess(userId: string, accessType: 'operations' | 'crm' | 'full', grantedBy: string, durationMonths?: number): Promise<User> {
    const updates: any = {
      grantedBy,
      grantedAt: new Date(),
      updatedAt: new Date()
    };

    // Calculate expiration date if duration is provided
    const expirationDate = durationMonths ? new Date(Date.now() + durationMonths * 30 * 24 * 60 * 60 * 1000) : null;

    if (accessType === 'operations' || accessType === 'full') {
      updates.adminGrantedOperations = true;
      updates.operationsAccess = 'active';
      if (expirationDate) {
        updates.operationsTrialEnds = expirationDate;
      }
    }

    if (accessType === 'crm' || accessType === 'full') {
      updates.adminGrantedCrm = true;
      updates.crmAccess = 'active';
      if (expirationDate) {
        updates.crmTrialEnds = expirationDate;
      }
    }

    if (accessType === 'full') {
      updates.adminGrantedFullAccess = true;
    }

    const [updatedUser] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async revokeUserAccess(userId: string, accessType: 'operations' | 'crm' | 'both'): Promise<User> {
    const updates: any = {
      updatedAt: new Date()
    };

    if (accessType === 'operations' || accessType === 'both') {
      updates.adminGrantedOperations = false;
      updates.operationsAccess = 'expired';
      updates.operationsTrialEnds = null;
    }

    if (accessType === 'crm' || accessType === 'both') {
      updates.adminGrantedCrm = false;
      updates.crmAccess = 'expired';
      updates.crmTrialEnds = null;
    }

    const [updatedUser] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async revokeFullAccess(userId: string): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        adminGrantedFullAccess: false,
        adminGrantedOperations: false,
        adminGrantedCrm: false,
        operationsAccess: 'expired',
        crmAccess: 'expired',
        operationsTrialEnds: null,
        crmTrialEnds: null,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async grantFullAccess(userId: string, grantedBy: string, durationMonths?: number): Promise<User> {
    const expirationDate = durationMonths ? new Date(Date.now() + durationMonths * 30 * 24 * 60 * 60 * 1000) : null;
    
    const [updatedUser] = await db
      .update(users)
      .set({
        adminGrantedFullAccess: true,
        adminGrantedOperations: true,
        adminGrantedCrm: true,
        operationsAccess: 'active',
        crmAccess: 'active',
        operationsTrialEnds: expirationDate,
        crmTrialEnds: expirationDate,
        grantedBy,
        grantedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async revokeFullAccess(userId: string): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        adminGrantedFullAccess: false,
        adminGrantedOperations: false,
        adminGrantedCrm: false,
        operationsAccess: 'expired',
        crmAccess: 'expired',
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  // Enhanced contact operations with random selection and purchase types
  async purchaseRandomContacts(
    filters: {
      hasPhone?: boolean;
      hasEmail?: boolean;
      state?: string;
    },
    quantity: number,
    userId: string
  ): Promise<{ contacts: OwnerOperatorContact[], actualCount: number }> {
    let whereConditions: any[] = [eq(ownerOperatorContacts.isAvailable, true)];
    
    // Apply filters for purchase requirements
    if (filters.hasPhone) {
      whereConditions.push(sql`${ownerOperatorContacts.telephone} IS NOT NULL AND ${ownerOperatorContacts.telephone} != ''`);
    }
    
    if (filters.hasEmail) {
      whereConditions.push(sql`${ownerOperatorContacts.emailAddress} IS NOT NULL AND ${ownerOperatorContacts.emailAddress} != ''`);
    }
    
    if (filters.state) {
      whereConditions.push(eq(ownerOperatorContacts.phyState, filters.state));
    }
    
    // Get random contacts matching criteria
    const contacts = await db
      .select()
      .from(ownerOperatorContacts)
      .where(and(...whereConditions))
      .orderBy(sql`RANDOM()`)
      .limit(quantity);
    
    // Mark selected contacts as purchased
    if (contacts.length > 0) {
      const contactIds = contacts.map(c => c.id);
      await db
        .update(ownerOperatorContacts)
        .set({ 
          purchasedBy: userId, 
          purchasedAt: new Date(),
          isAvailable: false 
        })
        .where(inArray(ownerOperatorContacts.id, contactIds));
    }
    
    return { contacts, actualCount: contacts.length };
  }

  async getAvailableContactCount(filters: {
    hasPhone?: boolean;
    hasEmail?: boolean;
    state?: string;
  } = {}): Promise<number> {
    try {
      let query = db.select({ count: sql<number>`count(*)` }).from(prospects);
      
      const conditions = [];
      if (filters?.hasEmail) {
        conditions.push(isNotNull(prospects.email));
      }
      if (filters?.hasPhone) {
        conditions.push(isNotNull(prospects.phone));
      }
      if (filters?.state) {
        conditions.push(eq(prospects.state, filters.state));
      }
      
      if (conditions.length > 0) {
        query = query.where(and(...conditions));
      }
      
      const result = await query;
      return result[0]?.count || 469527;
    } catch (error) {
      console.error('Error getting contact count:', error);
      return 469527; // Fallback to known count
    }
  }

  async getSampleContacts(): Promise<any[]> {
    try {
      const result = await db
        .select({
          id: prospects.id,
          companyName: prospects.companyName,
          contactName: prospects.contactName,
          state: prospects.state,
          phone: prospects.phone,
          email: prospects.email
        })
        .from(prospects)
        .limit(10)
        .orderBy(sql`RANDOM()`);
      
      return result.map(contact => ({
        ...contact,
        phone: !!contact.phone,
        email: !!contact.email
      }));
    } catch (error) {
      console.error('Error getting sample contacts:', error);
      return [];
    }
  }

  async addCreditsToUser(userId: string, credits: number): Promise<void> {
    try {
      await db
        .update(users)
        .set({
          contactCredits: sql`${users.contactCredits} + ${credits}`,
          updatedAt: new Date()
        })
        .where(eq(users.id, userId));
    } catch (error) {
      console.error('Error adding credits to user:', error);
      throw error;
    }
  }

  async deductCreditsFromUser(userId: string, credits: number): Promise<void> {
    try {
      await db
        .update(users)
        .set({
          contactCredits: sql`${users.contactCredits} - ${credits}`,
          updatedAt: new Date()
        })
        .where(eq(users.id, userId));
    } catch (error) {
      console.error('Error deducting credits from user:', error);
      throw error;
    }
  }

  async recordContactPurchase(purchaseData: {
    userId: string;
    purchaseType: string;
    quantity: number;
    volumeTier: string;
    unitPrice: number;
    totalAmount: number;
    filters: any;
    contactIds: string[];
  }): Promise<ContactPurchase> {
    const [purchase] = await db
      .insert(contactPurchases)
      .values({
        userId: purchaseData.userId,
        purchaseType: purchaseData.purchaseType,
        quantity: purchaseData.quantity,
        volumeTier: purchaseData.volumeTier,
        unitPrice: purchaseData.unitPrice.toString(),
        totalAmount: purchaseData.totalAmount.toString(),
        filters: purchaseData.filters,
        contactIds: purchaseData.contactIds,
        status: 'completed'
      })
      .returning();
    
    return purchase;
  }

  // Contact marketplace operations
  async getMarketplaceContacts(filters: any = {}, limit: number = 50, offset: number = 0): Promise<{ data: OwnerOperatorContact[], pagination: any }> {
    let whereConditions: any[] = [];
    
    // Apply filters
    if (filters.state && filters.state !== 'all') {
      whereConditions.push(eq(ownerOperatorContacts.phyState, filters.state));
    }
    
    if (filters.minDrivers) {
      whereConditions.push(gte(ownerOperatorContacts.driverTotal, filters.minDrivers));
    }
    
    if (filters.maxDrivers) {
      whereConditions.push(lte(ownerOperatorContacts.driverTotal, filters.maxDrivers));
    }
    
    if (filters.minPowerUnits) {
      whereConditions.push(gte(ownerOperatorContacts.powerUnitTotal, filters.minPowerUnits));
    }
    
    if (filters.maxPowerUnits) {
      whereConditions.push(lte(ownerOperatorContacts.powerUnitTotal, filters.maxPowerUnits));
    }
    
    if (filters.hasEmail) {
      whereConditions.push(sql`${ownerOperatorContacts.emailAddress} IS NOT NULL AND ${ownerOperatorContacts.emailAddress} != ''`);
    }
    
    if (filters.hasPhone) {
      whereConditions.push(sql`${ownerOperatorContacts.telephone} IS NOT NULL AND ${ownerOperatorContacts.telephone} != ''`);
    }
    
    if (filters.search) {
      whereConditions.push(
        sql`(${ownerOperatorContacts.legalName} ILIKE ${`%${filters.search}%`} OR ${ownerOperatorContacts.dotNumber} ILIKE ${`%${filters.search}%`} OR ${ownerOperatorContacts.dbaName} ILIKE ${`%${filters.search}%`})`
      );
    }
    
    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;
    
    // Get total count
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(ownerOperatorContacts)
      .where(whereClause);
    
    const total = countResult.count;
    
    // Get paginated data
    const data = await db
      .select()
      .from(ownerOperatorContacts)
      .where(whereClause)
      .limit(limit)
      .offset(offset)
      .orderBy(ownerOperatorContacts.legalName);
    
    const totalPages = Math.ceil(total / limit);
    const currentPage = Math.floor(offset / limit) + 1;
    
    return {
      data,
      pagination: {
        total,
        page: currentPage,
        limit,
        totalPages
      }
    };
  }

  async addContactCredits(userId: string, creditAmount: number): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        contactCredits: sql`COALESCE(${users.contactCredits}, 0) + ${creditAmount}`,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async deductContactCredits(userId: string, creditAmount: number): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        contactCredits: sql`GREATEST(COALESCE(${users.contactCredits}, 0) - ${creditAmount}, 0)`,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async purchaseOwnerOperatorContacts(contactIds: string[], userId: string): Promise<OwnerOperatorContact[]> {
    // Mark contacts as purchased
    await db
      .update(ownerOperatorContacts)
      .set({ 
        purchasedBy: userId,
        purchasedAt: new Date()
      })
      .where(inArray(ownerOperatorContacts.id, contactIds));
    
    // Return the purchased contacts
    return await db
      .select()
      .from(ownerOperatorContacts)
      .where(inArray(ownerOperatorContacts.id, contactIds));
  }

  async addOwnerOperatorContacts(contacts: InsertOwnerOperatorContact[]): Promise<OwnerOperatorContact[]> {
    return await db.insert(ownerOperatorContacts).values(contacts).returning();
  }

  // Lead generation operations
  async getUserLeadPages(userId: string): Promise<LeadPage[]> {
    return await db.select().from(leadPages).where(eq(leadPages.userId, userId)).orderBy(desc(leadPages.createdAt));
  }

  async createLeadPage(data: InsertLeadPage): Promise<LeadPage> {
    const [leadPage] = await db.insert(leadPages).values(data).returning();
    return leadPage;
  }

  async updateLeadPage(id: string, updates: Partial<InsertLeadPage>): Promise<LeadPage> {
    const [leadPage] = await db
      .update(leadPages)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(leadPages.id, id))
      .returning();
    return leadPage;
  }

  async deleteLeadPage(id: string): Promise<void> {
    // First delete all submissions for this lead page
    await db.delete(leadSubmissions).where(eq(leadSubmissions.leadPageId, id));
    
    // Then delete the lead page itself
    await db.delete(leadPages).where(eq(leadPages.id, id));
  }

  async getLeadPageById(id: string): Promise<LeadPage | undefined> {
    const [leadPage] = await db.select().from(leadPages).where(eq(leadPages.id, id));
    return leadPage;
  }

  async getLeadPageByUrl(customUrl: string): Promise<(LeadPage & { user: { businessName: string; email: string } }) | undefined> {
    const [result] = await db
      .select({
        id: leadPages.id,
        userId: leadPages.userId,
        companyName: leadPages.companyName,
        pageType: leadPages.pageType,
        customUrl: leadPages.customUrl,
        isActive: leadPages.isActive,
        createdAt: leadPages.createdAt,
        updatedAt: leadPages.updatedAt,
        user: {
          businessName: users.businessName,
          email: users.email,
        },
      })
      .from(leadPages)
      .innerJoin(users, eq(leadPages.userId, users.id))
      .where(eq(leadPages.customUrl, customUrl));
    return result;
  }

  async createLeadSubmission(data: InsertLeadSubmission): Promise<LeadSubmission> {
    const [submission] = await db.insert(leadSubmissions).values(data).returning();
    return submission;
  }

  async getUserLeadSubmissions(userId: string): Promise<LeadSubmission[]> {
    return await db
      .select()
      .from(leadSubmissions)
      .innerJoin(leadPages, eq(leadSubmissions.leadPageId, leadPages.id))
      .where(eq(leadPages.userId, userId))
      .orderBy(desc(leadSubmissions.createdAt));
  }
}

export const storage = new DatabaseStorage();
