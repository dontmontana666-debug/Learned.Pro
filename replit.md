# Learned - Community Learning Platform

## Overview
Learned is a community learning platform for Sri Lanka, inspired by Skool/Circle. It enables users to create and join educational communities, share courses, engage in discussions, and connect with other learners. The platform focuses on community engagement and learning-focused content, aiming to connect Sri Lankan learners with relevant educational resources, emphasizing local market needs and income potential.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Core Technologies
- **Frontend**: React 18 with TypeScript, Wouter for routing, TanStack React Query for state, Tailwind CSS, shadcn/ui, React Hook Form with Zod, Vite.
- **Backend**: Express.js with TypeScript, Node.js http module (with WebSocket support), esbuild.
- **Data Layer**: Zod schemas generated from Drizzle schemas (drizzle-zod) define core entities.
- **Storage**: In-memory storage (`server/storage.ts`) with seeded demo data, designed for easy migration to database-backed storage.

### UI/UX and Design
- **Responsive Design**: Fixed sidebar on desktop, bottom navigation on mobile.
- **Theming**: Light and dark modes with system preference detection.
- **Design System**: Inter and Poppins fonts, 4px base spacing, 12px border-radius. Color palette: Primary orange (#FF6B35), Secondary blue (#004E89), Accent yellow (#F7B801).
- **Navigation**: Breadcrumb navigation, active states for sidebar items, profile dropdown menu.
- **Interactive Elements**: Post interactions (like, bookmark), course enrollment, notifications, creation modals.

### Key Features
- **Community-Centric**: Users create/join communities; content access gated by membership.
- **AI-Powered Assistance**:
    - **Course Category Suggestions**: Autocomplete with AI-generated suggestions via OpenAI.
    - **Platform-Wide Text Suggestions**: Reusable components (`AISuggestInput`, `AISuggestTextarea`) offer contextual AI-generated text suggestions using GPT-4o-mini.
- **Content Management**:
    - **Posts**: Creation, comments, privacy, tagging, image/link attachments, social sharing via bottom sheet (WhatsApp, Telegram, Viber, Messages, Copy link).
    - **Classes**: Listings with filtering, LKR pricing, income potential (USD), industry tags, skill level, language, certification, and job openings tailored for the Sri Lankan market.
    - **Discussions**: Forum-like discussions with threaded conversations.
- **User Interaction**:
    - **Direct Messaging**: Comprehensive DM system with conversations, message history, and floating messages bar.
    - **Notifications**: In-app notifications with mark-as-read.
    - **Member Profiles**: Detailed profiles with follow/unfollow functionality.
    - **Global Community Switching**: `CommunityContext` allows users to switch communities, filtering content globally.
    - **Private Accounts**: Users can set accounts to private, requiring connection approval.
    - **Friend Tagging**: @-tagging friends in posts with privacy controls.
- **Community-Exclusive Features**: Dedicated community pages with tabs for posts, classroom (level-gated courses), calendar, members, leaderboards (9-level gamification), and about section.
- **Discover Communities**: Page for searching and filtering public communities by name, category, and language.
- **Community Subscription Flow**: Supports `free`, `paid` (monthly/yearly LKR pricing), and `invite_only` access types with a dedicated join modal.
- **Efficient Point System**: Configurable point values for content creation, interactions, learning, and engagement, tracked in activity logs.
- **Mobile-First UI**: Optimized members list and profile views with online status, level badges, and detailed user information.
- **Course Discovery and Enrollment**: Separate views for "My Courses" and "Explore Courses", with enrollment gated by community membership.
- **File Upload System**: Integrated with Replit App Storage for image and video uploads in posts, utilizing presigned URLs.

### Project Structure
- `client/`: React frontend
- `server/`: Express backend
- `shared/`: Shared types and schemas
- `migrations/`: Drizzle migrations (placeholder)
- `script/`: Build scripts

## External Dependencies

### UI Libraries
- **Radix UI**: Headless component primitives.
- **Embla Carousel**: Carousel functionality.
- **Lucide React**: Icon library.
- **date-fns**: Date formatting utilities.

### Development Tools
- **Drizzle Kit**: (Future) Database migrations and schema management.
- **TypeScript**: For type checking.
- **Vite plugins**: Replit-specific plugins.

### Third-Party Integrations
- **OpenAI API**: Used for AI-powered course category and text suggestions.
- **Cloudflare Stream**: HLS video hosting with encryption for anti-piracy protection.

## Authentication System

### Replit Auth Integration
- OIDC-based authentication via Replit Auth
- Supports Google, GitHub, Apple, and email/password login
- Session-based with PostgreSQL session storage
- Token refresh mechanism for long-lived sessions

### Account Types
- **Individual**: Personal accounts for learners and creators
- **Organization**: School/company accounts with domain-based verification

### Key Components
- `server/replit_integrations/auth/`: Auth integration (setupAuth, isAuthenticated, routes)
- `client/src/hooks/use-auth.ts`: React hook for auth state
- `client/src/pages/login.tsx`: Multi-step login with account type selection
- `shared/models/auth.ts`: User and organization types
- `shared/schema.ts`: Database schema with users, sessions, organizations tables

### Auth Routes
- `GET /api/login`: Initiates OIDC login flow
- `GET /api/callback`: OIDC callback handler  
- `GET /api/logout`: Logs out user and ends session
- `GET /api/auth/user`: Returns current authenticated user

### Protected Routes
- Use `isAuthenticated` middleware on server routes
- Use `useAuth()` hook on client to check auth state