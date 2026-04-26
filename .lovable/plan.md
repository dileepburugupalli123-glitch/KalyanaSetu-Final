# KalyanaSetu - Project Roadmap & Source of Truth

This document tracks the evolution of the KalyanaSetu platform, serving as the definitive guide for current status and upcoming features.

## Phase 1: UX Restructure (Completed)
*Refined the post-login experience to match premium matrimony standards.*

### 1. Public Landing
Verified `src/routes/index.tsx` matches target landing page design with appropriate "Login" calls to action.

### 2. Global Navigation
Implemented a consolidated top bar for logged-in users in `src/components/SiteHeader.tsx`.
Links: `Home (/dashboard)`, `Matches (/search)`, `Interests (/me/interests)`, `Messages (/me/inbox)`, `Subscription (/upgrade)`.

### 3. Dashboard Cleanup
Consolidated the dashboard into a streamlined view:
- **Header:** Condensed name and Profile ID.
- **Action Card:** Added the "Complete Your Profile" progress bar and quick-action icons.
- **Discovery:** Integrated Daily Recommendations and "You May Like" carousels.

### 4. Matches & Search
Enhanced `src/routes/search.tsx` with a dual-mode search (Criteria vs. Profile ID) and a responsive filter sidebar.

### 5. Profile Detail
Implemented `src/routes/profile.$profileCode.tsx` with high-privacy standards, including `LockedField` components to protect premium data like horoscope and contact info.

## Phase 2: Engagement & Core Logic (Active)
*Transitioning from UI to a fully functional matchmaking platform.*

### 1. Interest Lifecycle Management
- Implement "Accept/Decline" logic in `src/routes/me.interests.tsx`.
- Ensure mutual acceptance triggers the visibility of contact details.
- **Current Status:** Basic interest sending/listing is implemented in `connections-helpers.ts`.

### 2. Real-time Notifications & Inbox
- Integrate Supabase Realtime to notify users when they receive a new interest or message.
- Update `src/routes/me.inbox.tsx` to handle real-time chat between matched users.

### 3. Admin & Verification Workflow
- Build out `src/routes/admin.verifications.tsx` (or similar) to allow moderators to approve/reject profile photos and details.
- Implement the backend logic for `verification_status` transitions.

### 4. Payment Integration
- Replace hard-coded plan data in `src/routes/upgrade.tsx` with a real checkout flow.
- Connect to Stripe or Razorpay for subscription management.

## Technical Architecture

### Core Stack
- **Framework:** React with Vite.
- **Routing:** TanStack Router (Strict separation of route files and UI components).
- **State/Data:** TanStack Query for server state management.
- **Backend:** Supabase (Auth, DB, Storage, Realtime).
- **Styling:** Tailwind CSS + Shadcn UI.
- **Environment:** Local development using Vite and Bun.

### Routing Structure
- `src/routeTree.gen.ts`: Cleaned of ghost routes and non-page components.
- `/dashboard`: Primary entry point for authenticated users.
- `/onboarding`: Multi-step profile setup (Steps 1-6 + Photo Upload).
- `/search`: Profile discovery with complex filtering.
- `/me`: Profile management and privacy settings.
- `/profile/$profileCode`: Public-facing detail view of a member.

### Database Notes
- `profiles`: Main user data table. Includes `profile_complete_pct` and `verification_status`.
- `profile_interests`: Tracks interactions between users (`pending`, `accepted`, `declined`).
- `partner_preferences`: Stores search criteria for recommendations.

## UI/UX Standards
- **Primary Colors:** Maroon (#800020), Gold (#D4AF37), Cream (#FFFDD0).
- **Typography:** Cormorant Garamond (Serif) for headings; Inter (Sans) for body text.
- **Privacy:** Premium data (Mobile, Horoscope) must remain hidden behind `is_paid_member` and mutual interest checks.
