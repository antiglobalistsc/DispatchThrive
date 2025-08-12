# DispatchThrive - Dispatch Tools That Make Dispatchers Thrive

## Overview

DispatchThrive is a comprehensive business management platform that combines truck dispatch operations with CRM functionality. The platform features two powerful modes: **Operations** for managing owner-operators, loads, and documents ($49/month), and **CRM** for building carrier relationships and accessing the contact marketplace ($39/month). Users can get both modes with the Complete plan ($79/month) and receive 30-day free trials for each mode. The application includes subscription-based access control, admin user management with dedicated admin panel, Stripe payment integration, and a contact marketplace system where users can purchase verified owner operator contacts. The platform defaults to dark mode site-wide with theme toggle only available after login. Contact marketplace now requires CRM subscription to purchase contacts, showing sample data for non-subscribers. Admin accounts (ekletecka@gmail.com and dispatchthrive@gmail.com) have permanent full access to all 469,527+ prospect records in the contact marketplace with admin privileges (full access, 10,000 credits). Trial mode has been removed - these accounts maintain admin access at all times. Complete contact database imported with 445,464 new records from CSV (469,527 total including existing records). Admin functionality has been reorganized from profile page to dedicated admin panel (/admin/upload) with comprehensive user management, platform statistics, CSV upload capabilities, and system administration tools. The platform is built as a full-stack web application with React frontend and Express backend, using PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.
Branding preferences: Use "DispatchThrive" as the main brand name in the top left corner of the header navigation. Keep dropdown menu options simple: "Operations" and "CRM" without the word "Mode". The DispatchThrive name stays fixed in the top left and never changes location. Throughout the app, "Thrive" should be styled with primary blue color using `text-primary` class for consistent branding. No catchphrase should appear on the main landing page.
Customer support preferences: Chat widget automatically sends messages to server logs with email notifications to admin accounts (ekletecka@gmail.com, dispatchthrive@gmail.com). Uses SendGrid for email delivery when API key is configured, falls back to detailed console logging otherwise.

## System Architecture

The application follows a modern full-stack architecture with clear separation between frontend and backend components:

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Framework**: Radix UI components with shadcn/ui design system
- **Styling**: Tailwind CSS with CSS variables for theming
- **Build Tool**: Vite for development and production builds
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Replit Auth with OpenID Connect
- **Session Management**: Express sessions with PostgreSQL store
- **File Handling**: Multer for document uploads
- **API Design**: RESTful endpoints with consistent error handling

## Key Components

### Database Schema
The application uses Drizzle ORM with PostgreSQL and includes these main entities:
- **Users**: Authentication and user management (required for Replit Auth)
- **Clients**: Owner-operators with DOT numbers, company info, and commission rates
- **Loads**: Freight loads with pickup/delivery locations, amounts, and status tracking
- **Documents**: File storage for BOLs, insurance, permits, and contracts
- **Messages**: Communication system between dispatchers and clients
- **Revenue**: Financial tracking and reporting
- **Sessions**: Session storage for authentication (required for Replit Auth)

### Authentication System
- Integrated with Replit Auth using OpenID Connect
- Session-based authentication with PostgreSQL session store
- Middleware protection for API routes
- User profile management with OAuth claims

### Frontend Structure
- **Pages**: Modular page components for each main feature
- **Components**: Reusable UI components and layout components
- **Hooks**: Custom hooks for authentication and data fetching
- **Modals**: Form modals for creating clients, loads, and uploading documents

### API Endpoints
- **Auth**: `/api/auth/*` - User authentication and profile
- **Clients**: `/api/clients/*` - Client management CRUD operations
- **Loads**: `/api/loads/*` - Load management and tracking
- **Documents**: `/api/documents/*` - Document upload and retrieval
- **Messages**: `/api/messages/*` - Communication system
- **Revenue**: `/api/revenue/*` - Financial reporting
- **Dashboard**: `/api/dashboard/*` - Analytics and statistics

## Data Flow

1. **Authentication Flow**:
   - Users authenticate via Replit Auth
   - Sessions stored in PostgreSQL
   - Protected routes check authentication middleware

2. **Client Management**:
   - Add new owner-operators with DOT numbers
   - Track client status and commission rates
   - Generate portal tokens for client access

3. **Load Management**:
   - Create loads with pickup/delivery details
   - Track load status through lifecycle
   - Calculate commissions automatically

4. **Document Management**:
   - Upload files with categorization
   - Associate documents with clients/loads
   - Track expiration dates for compliance

5. **Communication**:
   - Send messages to clients
   - Track read status
   - Maintain communication history

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL database connection
- **drizzle-orm**: Type-safe database ORM
- **@tanstack/react-query**: Server state management
- **@radix-ui**: Accessible UI components
- **tailwindcss**: Utility-first CSS framework
- **wouter**: Lightweight React router
- **react-hook-form**: Form handling library
- **zod**: Schema validation
- **multer**: File upload handling

### Development Tools
- **TypeScript**: Type safety across the stack
- **Vite**: Fast development and build tool
- **ESBuild**: Fast JavaScript bundler for production
- **PostCSS**: CSS processing with Tailwind

### Authentication
- **openid-client**: OpenID Connect client for Replit Auth
- **passport**: Authentication middleware
- **express-session**: Session management
- **connect-pg-simple**: PostgreSQL session store

## Deployment Strategy

### Development
- Uses Vite dev server for frontend
- Express server with hot reloading via tsx
- PostgreSQL database connection via environment variables
- File uploads stored locally in development

### Production Build
- Frontend built with Vite to static assets
- Backend bundled with ESBuild for Node.js
- Database migrations handled via Drizzle Kit
- Environment variables for database and session configuration

### Database Management
- Drizzle migrations in `/migrations` directory
- Schema definitions in `shared/schema.ts`
- Database URL configuration via environment variables
- Session table required for Replit Auth compliance

### File Storage
- Local file storage for documents in development
- Configurable upload directory
- File size limits and type validation
- Metadata stored in database with file paths

The application is designed to be scalable and maintainable, with clear separation of concerns and type safety throughout the stack. The architecture supports both development and production deployments with minimal configuration changes.