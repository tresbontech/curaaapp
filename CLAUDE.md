# CLAUDE.md — CURAA Property Rental Platform

> **Last updated:** 2026-05-29
> **Purpose:** Single source of truth for AI agents (Claude Code, Cursor, Copilot) and human developers building CURAA.
> **Read this file first. Do not deviate from the architecture, conventions, or guardrails defined here.**

---

## Table of Contents

1. [Project Identity](#1-project-identity)
2. [Product Vision & Context](#2-product-vision--context)
3. [Stack Decisions & Rationale](#3-stack-decisions--rationale)
4. [Architecture](#4-architecture)
5. [Data Model](#5-data-model)
6. [API & Cloud Functions Reference](#6-api--cloud-functions-reference)
7. [Frontend Structure](#7-frontend-structure)
8. [Security Rules](#8-security-rules)
9. [AI Guardrails for Development](#9-ai-guardrails-for-development)
10. [Setup Guide](#10-setup-guide)
11. [Sprint Plan & Milestones](#11-sprint-plan--milestones)
12. [Gap Analysis — What Is Missing](#12-gap-analysis--what-is-missing)
13. [Testing Strategy](#13-testing-strategy)
14. [Coding Conventions](#14-coding-conventions)
15. [Environment Variables](#15-environment-variables)
16. [Deployment & CI/CD](#16-deployment--cicd)
17. [Compliance & Legal Guardrails](#17-compliance--legal-guardrails)
18. [Risk Register](#18-risk-register)
19. [Architecture Evolution Triggers](#19-architecture-evolution-triggers)
20. [Companion Documents](#20-companion-documents)

---

## 1. Project Identity

```
Name:           CURAA
Full name:      CURAA Property Rental Platform
Type:           Two-sided rental marketplace (SaaS, web-based, PWA)
Product owner:  Oluwole
MVP target:     Beta in ~16 weeks · 100 properties · 500 users · single metro
Repo structure: Monorepo (frontend/ + functions/)
```

**One-sentence product:** For renters who waste hours on scattered, scam-prone listings, and for property managers buried in manual application admin, CURAA is a rental marketplace that makes location-based discovery and the apply-screen-decide loop fast, transparent, and fair.

---

## 2. Product Vision & Context

### Vision
Make finding a home and filling a vacancy fast, transparent, and fair — for everyone on both sides of the lease.

### Three user classes

| Class | Description | Privilege scope |
|-------|-------------|-----------------|
| **Renter** | Searches, saves, applies, messages, tracks status | Own profile, saves, applications, messages |
| **Property Manager** | Lists properties, reviews/decides applications, messages | Own listings & applicants for those listings |
| **Administrator** | Platform oversight, trust & safety, configuration | Elevated, scoped, fully audited |

### The core loop (the thing that must work for MVP)
```
Renter: Search → View detail → Save → Apply → Track status → Message
Manager: List property → Receive applications → Review → Decide → Message
```
Every status change triggers a notification. Messaging is scoped to an application context. This keeps both sides informed and all records in one auditable place.

### North Star metric
**Completed application-to-decision cycles per month** — every cycle means a renter found a home worth applying to and a manager made a decision on the platform.

### MVP success targets
- Application completion rate (started → submitted): ≥ 65%
- Median manager response time: < 72 hours
- Search → property-detail view rate: ≥ 60%
- Manager register → first published listing: ≥ 70%
- Fraudulent-listing rate: < 1%

---

## 3. Stack Decisions & Rationale

### MVP Stack (Phase 1 — why each choice was made)

| Layer | Technology | Why this, specifically |
|-------|------------|----------------------|
| **Frontend** | React 18 (Vite) | Fastest DX for SPA; rich ecosystem; Vite gives sub-second HMR; easy path to SSR/Next.js later if needed |
| **Styling** | Tailwind CSS | Utility-first = rapid iteration without style drift; purges unused CSS for tiny bundles; mobile-first responsive classes built-in |
| **Backend / API** | Firebase Cloud Functions v2 (Node.js) | Serverless = scales to zero (critical for pre-revenue MVP); event-triggered functions remove polling; co-located with data layer; v2 has better cold starts and concurrency than v1 |
| **Database** | Cloud Firestore | Real-time listeners (onSnapshot) give instant UI updates without polling — a consumer-grade feel for free; flexible schema for rapid iteration; server-side security rules enforce RBAC at the data layer; subcollections for photos and messages |
| **Authentication** | Firebase Authentication | Email/password + Google OAuth out of the box; custom claims for role management (renter/manager); built-in session persistence; handles token refresh automatically |
| **File Storage** | Firebase Storage | Integrated security rules mirror Firestore; size/content-type restrictions enforce photo limits; Resize Images extension auto-generates web-optimised thumbnails |
| **Email** | Firebase Extensions (Trigger Email + SendGrid) | Zero backend code for transactional email; watches a `/mail` collection and sends via SendGrid; template-based for easy status-change emails |
| **Maps / Geo** | Google Maps JS API | Same GCP project as Firebase = single billing; native geocoding; map pins for property visualisation; upgradeable to clustering at scale |
| **Hosting** | Firebase Hosting | CDN-backed; instant deploys via `firebase deploy`; preview channels for PR review; free SSL |
| **State management** | React Context + useReducer | Sufficient for MVP scope without Redux boilerplate; real-time Firestore listeners are the primary data source, so client state is thin |
| **CI/CD** | GitHub Actions + Firebase deploy | Industry-standard; secrets injected from GitHub; environment promotion gates (dev → staging → prod) |

### Why NOT these alternatives (considered and rejected for MVP)

| Rejected option | Reason |
|----------------|--------|
| **Next.js SSR** | Adds complexity (server runtime, edge functions); no SEO need for an app behind auth; Vite SPA is faster to build and deploy |
| **Supabase / PostgreSQL** | Strong option, but no native real-time listeners as seamless as Firestore's onSnapshot; would need WebSocket layer; PostgreSQL is the *target* for Phase 3, not MVP |
| **Express.js REST API** | Requires always-on server; adds cost and ops burden; serverless functions handle MVP traffic patterns better (bursty, scale-to-zero) |
| **Redux / Zustand** | Over-engineering for MVP; Firestore real-time listeners are the state management; Context + useReducer handles the thin UI state layer |
| **MongoDB** | No native real-time; weaker security rules story; Firestore's security rules enforce RBAC at data layer without middleware |
| **AWS Amplify** | Viable but heavier abstractions; Firebase's emulator suite is better for local dev; tighter GCP/Maps integration |

### Target Stack (Phase 3 — Scale)

When evolution triggers fire, CURAA graduates component-by-component:

| Concern | Evolves to | Trigger |
|---------|-----------|---------|
| Data | PostgreSQL (Multi-AZ) | Complex joins, reporting, transactional integrity |
| Search | Elasticsearch / Algolia | > ~500 properties or relevance complaints |
| Compute | Containerised microservices (ECS Fargate) + API Gateway | Hot paths need independent scaling; cold starts hurt UX |
| Cache | Redis (ElastiCache) | Session management, hot reads, rate limiting at scale |
| CDN | CloudFront + S3 + Lambda (image processing) | Media volume / delivery latency |
| Queue | SQS / Redis streams | Async processing (emails, analytics, background jobs) |

**The key design decision:** all data access and external calls are wrapped behind service interfaces from R1 (MVP). Clients never call Firestore directly in business logic — they call service wrappers (`firebase/properties.js`, `firebase/applications.js`) that can be swapped to REST endpoints without changing callers.

---

## 4. Architecture

### MVP Architecture (R1)
```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React 18 + Vite)                │
│                                                              │
│  Renter Portal          │     Manager Portal                │
│  - Search.jsx            │     - Dashboard.jsx               │
│  - PropertyDetail.jsx    │     - CreateListing.jsx           │
│  - Apply.jsx             │     - ApplicationInbox.jsx        │
│  - SavedProperties.jsx   │     - ApplicantDetail.jsx         │
│  - ApplicationStatus.jsx │     - MessageThread.jsx           │
│                                                              │
│  Shared: Navbar, ProtectedRoute, RoleRoute, UI components   │
├──────────────────────────────────────────────────────────────┤
│             Firebase Authentication (JWT + Custom Claims)     │
│             ↕ onAuthStateChanged listener                    │
├──────────────────────────────────────────────────────────────┤
│  Cloud Firestore          │  Firebase Storage                │
│  - /users                 │  - /properties/{id}/*.jpg        │
│  - /properties            │  - /applications/{id}/*          │
│  - /applications          │                                  │
│  - /messages              │  Firebase Extensions:            │
│  - /savedProperties       │  - Trigger Email (SendGrid)      │
│  - /mail (trigger email)  │  - Resize Images                 │
│                           │  - Delete User Data              │
├──────────────────────────────────────────────────────────────┤
│  Cloud Functions v2 (Node.js)                                │
│  - onNewApplication → email manager                          │
│  - onApplicationStatusChange → email renter                  │
│  - onNewMessage → email other party                          │
│  - searchProperties (callable)                               │
├──────────────────────────────────────────────────────────────┤
│  Google Maps JS API  │  Firebase Hosting (CDN)  │  GitHub CI │
└──────────────────────────────────────────────────────────────┘
```

### Target Architecture (R3 — Scale)
```
┌──────────────────────────────────────────────────────────────┐
│                    Frontend (React / Next.js)                 │
├──────────────────────────────────────────────────────────────┤
│                    API Gateway (Kong / AWS API GW)            │
│          Auth · Rate Limiting · Routing · Versioning         │
├──────────────────────────────────────────────────────────────┤
│  User       │ Property    │ Application │ Payment            │
│  Service    │ Service     │ Service     │ Service            │
├─────────────┼─────────────┼─────────────┼────────────────────┤
│  Notification│ Search     │ Document    │ Analytics          │
│  Service    │ Service     │ Service     │ Service            │
├─────────────┼─────────────┼─────────────┼────────────────────┤
│  Lease      │ Media       │ Audit       │ Integration        │
│  Service    │ Service     │ Service     │ Service            │
├──────────────────────────────────────────────────────────────┤
│  PostgreSQL │ Elasticsearch │ Redis │ S3 + CDN │ SQS        │
└──────────────────────────────────────────────────────────────┘
```

---

## 5. Data Model

### Firestore Collections

#### `/users/{userId}`
```javascript
{
  uid: string,            // Firebase Auth UID
  email: string,
  role: 'renter' | 'manager',  // Set via custom claims too
  fullName: string,
  phone: string,          // Optional
  dateOfBirth: string,    // Optional, for verification
  profilePictureUrl: string,
  // Renter-specific (pre-fill applications)
  employmentStatus: string,
  employer: string,
  monthlyIncome: number,
  // Timestamps
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

#### `/properties/{propertyId}`
```javascript
{
  managerId: string,       // ref → users (denormalised for ownership checks)
  title: string,
  description: string,
  propertyType: string,    // 'apartment' | 'house' | 'condo' | 'townhouse'
  // Address
  addressLine1: string,
  city: string,
  state: string,
  zipCode: string,
  country: string,         // default 'USA'
  geoPoint: GeoPoint,     // { latitude, longitude } for map pins
  // Details
  bedrooms: number,
  bathrooms: number,       // decimal (1.5 etc.)
  squareFeet: number,
  monthlyRent: number,     // CRITICAL: renamed from 'rent' for clarity
  securityDeposit: number,
  // Amenities
  petFriendly: boolean,
  parkingAvailable: boolean,
  laundryAvailable: boolean,
  amenities: string[],     // free-form tags
  // Media
  photoUrls: string[],     // max 8
  // Lifecycle
  availableDate: string,   // ISO date
  status: 'draft' | 'available' | 'rented' | 'maintenance',
  // Timestamps
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```
**Composite indexes:** `status + city + bedrooms + rent` (search); `managerId + createdAt desc` (dashboard)

#### `/properties/{propertyId}/photos/{photoId}`
```javascript
{
  url: string,
  storagePath: string,     // For deletion
  sortOrder: number,
  uploadedAt: Timestamp
}
```

#### `/savedProperties/{savedId}`
```javascript
{
  userId: string,
  propertyId: string,
  savedAt: Timestamp
}
```
**Composite index:** `userId + savedAt desc`

#### `/applications/{applicationId}`
```javascript
{
  propertyId: string,
  renterId: string,
  managerId: string,       // DENORMALISED — avoids cross-collection queries for inbox
  status: 'pending' | 'approved' | 'declined' | 'withdrawn',
  // Applicant info (snapshot at submission time)
  coverNote: string,
  fullName: string,
  email: string,
  phone: string,
  employmentStatus: string,
  monthlyIncome: number,
  moveInDate: string,
  additionalOccupants: number,
  petDetails: string,
  previousLandlordInfo: object,  // JSONB equivalent
  references: object[],
  // Screening (Phase 2+)
  applicationFeePaid: boolean,
  backgroundCheckStatus: string,
  creditScore: number,
  // Timestamps
  submittedAt: Timestamp,
  processedAt: Timestamp,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```
**Composite indexes:** `managerId + status + submittedAt desc` (inbox); `renterId + submittedAt desc` (status view)

#### `/messages/{messageId}`
```javascript
{
  applicationId: string,   // Scopes thread to an application
  senderId: string,
  senderRole: 'renter' | 'manager',
  body: string,
  read: boolean,
  sentAt: Timestamp
}
```
**Composite index:** `applicationId + sentAt asc`

#### `/mail/{mailId}` (consumed by Trigger Email extension)
```javascript
{
  to: string,
  template: {
    name: string,         // e.g. 'application-approved', 'new-message'
    data: object          // Template variables
  }
}
```

### Entity relationships
```
User (manager) 1 → N Property
Property        1 → N Application
User (renter)   1 → N Application
Application     1 → N Message
User (renter)   1 → N SavedProperty
Property        N ↔ N Amenity (via amenities[] array for MVP; junction table at scale)
```

### PostgreSQL schema (target — Phase 3)

When the relational store is introduced, the schema maps directly:

```sql
CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role_type     VARCHAR(50) NOT NULL,  -- 'renter', 'property_manager', 'admin'
  first_name    VARCHAR(100) NOT NULL,
  last_name     VARCHAR(100) NOT NULL,
  phone         VARCHAR(20),
  date_of_birth DATE,
  profile_picture_url TEXT,
  email_verified BOOLEAN DEFAULT FALSE,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE properties (
  id              SERIAL PRIMARY KEY,
  property_manager_id INTEGER REFERENCES users(id),
  title           VARCHAR(255) NOT NULL,
  description     TEXT,
  property_type   VARCHAR(50),
  address_line1   VARCHAR(255) NOT NULL,
  address_line2   VARCHAR(255),
  city            VARCHAR(100) NOT NULL,
  state           VARCHAR(50) NOT NULL,
  zip_code        VARCHAR(10) NOT NULL,
  country         VARCHAR(50) DEFAULT 'USA',
  latitude        DECIMAL(10, 8),
  longitude       DECIMAL(11, 8),
  bedrooms        INTEGER NOT NULL,
  bathrooms       DECIMAL(3, 1) NOT NULL,
  square_feet     INTEGER,
  monthly_rent    DECIMAL(10, 2) NOT NULL,
  security_deposit DECIMAL(10, 2),
  pet_friendly    BOOLEAN DEFAULT FALSE,
  parking_available BOOLEAN DEFAULT FALSE,
  laundry_available BOOLEAN DEFAULT FALSE,
  utilities_included TEXT[],
  available_date  DATE,
  status          VARCHAR(50) DEFAULT 'available',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE applications (
  id              SERIAL PRIMARY KEY,
  property_id     INTEGER REFERENCES properties(id),
  applicant_id    INTEGER REFERENCES users(id),
  status          VARCHAR(50) DEFAULT 'pending',
  monthly_income  DECIMAL(10, 2),
  employment_status VARCHAR(100),
  move_in_date    DATE,
  additional_occupants INTEGER DEFAULT 0,
  pet_details     TEXT,
  previous_landlord_info JSONB,
  references      JSONB,
  application_fee_paid BOOLEAN DEFAULT FALSE,
  background_check_status VARCHAR(50),
  credit_score    INTEGER,
  submitted_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  processed_at    TIMESTAMP,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 6. API & Cloud Functions Reference

### Cloud Functions entry point (`functions/index.js`)
```javascript
const { initializeApp } = require('firebase-admin/app')
initializeApp()

exports.onApplicationStatusChange = require('./applications').onStatusChange
exports.onNewMessage              = require('./messaging').onNewMessage
exports.onNewApplication          = require('./applications').onNewApplication
exports.searchProperties          = require('./properties').searchProperties
```

### Application functions (`functions/applications.js`)

**onStatusChange** — Firestore trigger on `/applications/{appId}` update. When status changes, emails the renter with the new status via the `/mail` collection + SendGrid template.

**onNewApplication** — Firestore trigger on `/applications/{appId}` create. Emails the manager that a new application arrived.

### Messaging functions (`functions/messaging.js`)

**onNewMessage** — Firestore trigger on `/messages/{msgId}` create. Determines the other party from the linked application and emails them a preview.

### Property search (`functions/properties.js`)

**searchProperties** — Callable function. Accepts `{ city, minRent, maxRent, bedrooms }`. Queries Firestore with compound filters. Returns up to 50 results ordered by rent. MVP does city-level filtering; geo-radius is a Phase 2 upgrade.

### API contract shape (for all endpoints)
```json
{
  "status": "success",
  "data": {
    "properties": [...],
    "pagination": { "page": 1, "limit": 20, "total": 150, "total_pages": 8 }
  }
}
```

### REST endpoints (target, implemented via callable functions for MVP)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/v1/properties/search` | Search by location + filters |
| GET | `/api/v1/properties/{id}` | Property detail |
| POST | `/api/v1/applications` | Submit application |
| GET | `/api/v1/applications` | List my applications (role-scoped) |
| PATCH | `/api/v1/applications/{id}` | Decide / withdraw |

---

## 7. Frontend Structure

```
src/
├── main.jsx                          # Entry point
├── App.jsx                           # Router + providers
├── firebase/
│   ├── config.js                     # initializeApp, exports: auth, db, storage, functions
│   ├── auth.js                       # signIn, signUp, signOut, role helpers
│   ├── properties.js                 # Firestore CRUD wrappers (THE SERVICE INTERFACE)
│   ├── applications.js               # Application CRUD wrappers
│   └── storage.js                    # Photo upload with progress tracking
├── context/
│   ├── AuthContext.jsx               # onAuthStateChanged provider + role state
│   └── AppContext.jsx                # Global UI state (modals, toasts, filters)
├── hooks/
│   ├── useAuth.js                    # Convenience hook for auth context
│   ├── useProperties.js              # Real-time listener via onSnapshot
│   ├── useApplications.js            # Real-time listener for applications
│   └── useMessages.js               # Real-time messages via onSnapshot
├── pages/
│   ├── auth/
│   │   ├── Login.jsx
│   │   └── Register.jsx              # Role selection at registration
│   ├── renter/
│   │   ├── Search.jsx                # City + filters + grid
│   │   ├── PropertyDetail.jsx        # Gallery, amenities, map pin
│   │   ├── SavedProperties.jsx
│   │   ├── Apply.jsx                 # Pre-filled from profile
│   │   └── ApplicationStatus.jsx     # Track all applications
│   └── manager/
│       ├── Dashboard.jsx             # Listings table + status badges
│       ├── CreateListing.jsx         # Form + multi-photo upload
│       ├── EditListing.jsx
│       ├── ApplicationInbox.jsx      # Filter by status + unread badges
│       ├── ApplicantDetail.jsx       # Structured review + approve/decline
│       └── MessageThread.jsx         # Real-time messages
├── components/
│   ├── layout/
│   │   ├── Navbar.jsx
│   │   ├── ProtectedRoute.jsx        # Redirects unauthenticated users
│   │   └── RoleRoute.jsx             # Redirects wrong-role users
│   ├── property/
│   │   ├── PropertyCard.jsx
│   │   ├── PropertyGrid.jsx
│   │   ├── PhotoGallery.jsx          # With lightbox
│   │   └── FilterBar.jsx
│   ├── application/
│   │   ├── ApplicationCard.jsx
│   │   ├── StatusBadge.jsx
│   │   └── ApplicationForm.jsx
│   └── ui/
│       ├── Button.jsx
│       ├── Input.jsx
│       ├── Modal.jsx
│       ├── EmptyState.jsx
│       └── Toast.jsx
└── utils/
    ├── formatters.js                 # Currency, date, address formatting
    └── validators.js                 # Form validation helpers
```

### Key frontend patterns

**Service interface pattern** — All Firestore access goes through `firebase/*.js` wrappers. Components NEVER import Firestore directly. This is the seam that allows swapping to REST endpoints in Phase 3.

```javascript
// ✅ CORRECT — import from service wrapper
import { getProperties, createProperty } from '../firebase/properties'

// ❌ WRONG — never import Firestore directly in components
import { collection, query, where } from 'firebase/firestore'
```

**Real-time listeners** — Use `onSnapshot` for live data, unsubscribe on unmount:
```javascript
useEffect(() => {
  const unsub = onSnapshot(q, snap => { ... }, err => { ... })
  return unsub  // cleanup
}, [deps])
```

**Photo upload with progress:**
```javascript
// firebase/storage.js
export function uploadPropertyPhoto(propertyId, file, onProgress) {
  const path = `properties/${propertyId}/${Date.now()}_${file.name}`
  const storageRef = ref(storage, path)
  const task = uploadBytesResumable(storageRef, file)
  return new Promise((resolve, reject) => {
    task.on('state_changed',
      snap => onProgress?.(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
      reject,
      async () => {
        const url = await getDownloadURL(task.snapshot.ref)
        resolve({ url, path })
      }
    )
  })
}
```

---

## 8. Security Rules

### Firestore Security Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() { return request.auth != null; }
    function isOwner(userId) { return request.auth.uid == userId; }
    function isManager() { return request.auth.token.role == 'manager'; }
    function isRenter() { return request.auth.token.role == 'renter'; }

    // Users — any signed-in user can read profiles; only own profile writable
    match /users/{userId} {
      allow read: if isSignedIn();
      allow write: if isOwner(userId);
    }

    // Properties — public read, manager-only write (own listings only)
    match /properties/{propertyId} {
      allow read: if true;
      allow create: if isManager();
      allow update, delete: if isManager()
        && resource.data.managerId == request.auth.uid;

      match /photos/{photoId} {
        allow read: if true;
        allow write: if isManager()
          && get(/databases/$(database)/documents/properties/$(propertyId))
             .data.managerId == request.auth.uid;
      }
    }

    // Saved properties — renter owns their saves
    match /savedProperties/{savedId} {
      allow read, write: if isSignedIn()
        && isOwner(resource.data.userId);
      allow create: if isRenter()
        && request.resource.data.userId == request.auth.uid;
    }

    // Applications — renter creates; both parties read their own
    match /applications/{applicationId} {
      allow create: if isRenter();
      allow read: if isSignedIn()
        && (resource.data.renterId == request.auth.uid
            || resource.data.managerId == request.auth.uid);
      allow update: if isSignedIn()
        && (resource.data.managerId == request.auth.uid
            || (resource.data.renterId == request.auth.uid
                && request.resource.data.status == 'withdrawn'));
    }

    // Messages — only parties on the linked application
    match /messages/{messageId} {
      allow create: if isSignedIn();
      allow read: if isSignedIn()
        && exists(/databases/$(database)/documents/applications/$(resource.data.applicationId))
        && (get(/databases/$(database)/documents/applications/$(resource.data.applicationId))
            .data.renterId == request.auth.uid
         || get(/databases/$(database)/documents/applications/$(resource.data.applicationId))
            .data.managerId == request.auth.uid);
    }
  }
}
```

### Firebase Storage Rules
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Property photos — managers upload, public read
    match /properties/{propertyId}/{fileName} {
      allow read: if true;
      allow write: if request.auth != null
        && request.auth.token.role == 'manager'
        && request.resource.size < 5 * 1024 * 1024    // 5 MB max
        && request.resource.contentType.matches('image/.*');
    }
    // Application documents — renter uploads, both parties read
    match /applications/{applicationId}/{fileName} {
      allow write: if request.auth != null
        && request.resource.size < 10 * 1024 * 1024;  // 10 MB max
      allow read: if request.auth != null;
    }
  }
}
```

---

## 9. AI Guardrails for Development

### General rules for AI agents working on this codebase

```
ROLE: You are building a property rental platform that handles sensitive personal
and financial data. Every line of code you write touches real people's housing
decisions. Act accordingly.
```

#### 9.1 — Security guardrails (NEVER violate)

1. **Never hardcode secrets.** API keys, Firebase config, SendGrid keys — all go in `.env.local` or GitHub Secrets. Never commit `.env` files. If you see a secret in code, flag it immediately.

2. **Never bypass security rules.** Firestore and Storage security rules are the last line of defence. Never use `allow read, write: if true` on any collection except properties (public read only). Never disable App Check for convenience.

3. **Never trust client input.** Validate on both client AND server (Cloud Functions). Never pass user-supplied data directly into queries without sanitisation. Always check ownership server-side — a client can lie about `managerId`.

4. **Never store raw PII unnecessarily.** Don't log email addresses, phone numbers, income, or SSN-adjacent data to console or analytics. Application data stays in Firestore with rules; never mirror it to unprotected stores.

5. **Never expose one party's data to another.** A renter must never see another renter's application. A manager must never see applications for properties they don't own. The security rules enforce this — don't write UI code that assumes trust.

6. **Auth tokens are sacred.** Never log JWTs. Never pass tokens in URL parameters. Never store tokens in localStorage (Firebase SDK handles persistence correctly — don't interfere).

#### 9.2 — Data integrity guardrails

7. **Denormalisation is intentional.** `managerId` on applications exists to avoid cross-collection queries. When you denormalise, document WHY in a code comment. Never denormalise without a query justification.

8. **Timestamps are server-generated.** Always use `serverTimestamp()` for `createdAt`/`updatedAt`. Never use `new Date()` — client clocks lie.

9. **Status transitions are one-way.** Applications go `pending → approved/declined/withdrawn`. Never allow `approved → pending` or `declined → approved`. Enforce this in security rules AND Cloud Functions.

10. **Deletes are soft deletes in MVP.** Use status fields (`is_active`, listing status) rather than document deletion. Hard deletes only via admin action or GDPR/account-deletion flow.

#### 9.3 — Code quality guardrails

11. **Service interface pattern is mandatory.** All Firestore/Storage access goes through `firebase/*.js` wrappers. Components never import `firebase/firestore` directly. This is how we swap to REST in Phase 3 without rewriting every component.

12. **Every hook unsubscribes.** Real-time listeners (`onSnapshot`) must return their unsubscribe function from `useEffect`. Memory leaks from orphaned listeners will kill performance and inflate Firestore costs.

13. **No `any` types.** If using TypeScript (recommended for Phase 2+), never use `any`. Define interfaces for every Firestore document shape.

14. **Error states are required.** Every data-fetching component must handle: loading, success, error, and empty states. Never show a blank screen on failure.

15. **Mobile-first, always.** Write Tailwind classes mobile-first: `className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3"`. Test on 375px viewport width as the minimum.

#### 9.4 — Fair Housing & compliance guardrails (CRITICAL)

16. **Never build discriminatory filters.** Do not add filters for race, religion, familial status, disability, sex, national origin, or colour. Do not add proxy filters (e.g. filtering by school district as a proxy for demographics). This violates the Fair Housing Act.

17. **Screening criteria must be consistent.** If you build any screening/scoring logic, it must apply identical criteria to every applicant for a given listing. Never build "AI scoring" that uses opaque signals — every input must be explicit and reviewable.

18. **Human-in-the-loop for decisions.** Automated signals (income verification, document checks) are advisory. Never build a system that automatically approves or rejects an application without manager action. The manager clicks the button.

19. **Audit everything.** Every application decision (approve/decline + reason) must be logged with timestamp and actor. This creates the defensible records required under fair housing law.

20. **No algorithmic rent pricing.** Do not build features that aggregate competitor data to recommend rent prices. The DOJ settlement against RealPage (2025) constrains this. Any future pricing-assist feature uses only the manager's own data + public market data, and is disabled in restricted jurisdictions.

#### 9.5 — Performance guardrails

21. **Pagination is mandatory.** Every list query must use `.limit()`. Default page size: 20. Max page size: 50. Never load an unbounded collection.

22. **Images are capped.** Max 8 photos per listing. Max 5 MB per photo. Use the Resize Images extension to auto-generate 800px and 400px variants. Always serve the smallest variant that fits.

23. **Firestore reads are expensive.** Design queries to hit indexes. Use composite indexes (declared in `firestore.indexes.json`). Avoid `in` queries with more than 10 values. Never do client-side joins across collections for list views.

24. **Offline persistence for search.** Enable `enablePersistence()` for the renter search flow so cached results display instantly on revisit.

#### 9.6 — AI code generation guardrails

25. **Read CLAUDE.md before generating any code.** If your generated code contradicts the architecture, data model, or conventions in this file, the code is wrong and this file is right.

26. **Match existing patterns.** Before creating a new component, look at existing components in the same directory. Match the naming convention, file structure, import style, and error-handling pattern.

27. **Don't invent new patterns.** If the codebase uses `useProperties()` hooks with onSnapshot, don't introduce React Query for a new collection. Consistency beats local optimisation.

28. **Explain trade-offs.** If you're making an architectural choice (e.g. adding a new dependency, changing data shape), explain why in a code comment. Future-you (or future-AI) needs the context.

29. **Test your assumptions.** If you're unsure whether a Firestore query will hit an index, check `firestore.indexes.json`. If you're unsure about a security rule, test against the emulator. Don't ship guesses.

30. **Never generate placeholder/lorem-ipsum code for production.** Seed data goes in a clearly marked `seed/` directory. Demo content is never mixed with production code.

---

## 10. Setup Guide

### Prerequisites

```bash
# Required versions
node --version    # 18+ required (20 LTS recommended)
npm --version     # 9+ required
git --version     # Any recent version

# Install Firebase CLI globally
npm install -g firebase-tools

# Verify
firebase --version  # Should be 13+
```

### Step 1 — Firebase project creation

```bash
# Login to Firebase (opens browser)
firebase login

# Create two projects (dev and prod)
firebase projects:create curaa-dev
firebase projects:create curaa-prod
```

**In the Firebase Console (https://console.firebase.google.com):**

1. Select the `curaa-dev` project
2. **Authentication** → Sign-in method → Enable:
   - Email/Password
   - Google
3. **Firestore Database** → Create database → Start in **production mode** → Choose region (us-central1 recommended for MVP)
4. **Storage** → Get started → Start in **production mode**
5. **Hosting** → Get started

Repeat for `curaa-prod`.

### Step 2 — Google Maps API key

1. Go to **Google Cloud Console** → Select the `curaa-dev` project
2. **APIs & Services** → **Library** → Enable:
   - Maps JavaScript API
   - Geocoding API
   - Places API
3. **Credentials** → Create credentials → **API key**
4. **Restrict the key:**
   - Application restriction: HTTP referrers → add `localhost:*` and your domain
   - API restriction: Restrict to the three APIs above
5. Copy the key for `.env.local`

### Step 3 — SendGrid setup

1. Create a SendGrid account (https://sendgrid.com)
2. **Settings** → **Sender Authentication** → Verify your domain (critical for deliverability)
3. **Email API** → **Dynamic Templates** → Create templates:
   - `new-application` — "New application for {propertyTitle}"
   - `application-approved` — "Application approved"
   - `application-declined` — "Application update"
   - `application-withdrawn` — "Application withdrawn"
   - `new-message` — "New message from {name}"
4. **Settings** → **API Keys** → Create key with "Mail Send" permission only
5. Save the key for Firebase extension config

### Step 4 — Repository setup

```bash
# Clone / create repo
mkdir curaa-platform && cd curaa-platform
git init

# Create project structure
mkdir -p frontend functions seed docs

# Firebase init
firebase init

# Select these features (spacebar to toggle):
# ✅ Firestore: Configure security rules and indexes
# ✅ Functions: Configure a Cloud Functions directory
# ✅ Storage: Configure and deploy rules
# ✅ Hosting: Configure files for Firebase Hosting
# ✅ Emulators: Set up local emulators

# When prompted:
# - Firestore rules file: firestore.rules
# - Firestore indexes: firestore.indexes.json
# - Functions language: JavaScript
# - Functions directory: functions
# - ESLint: Yes
# - Install dependencies: Yes
# - Storage rules: storage.rules
# - Public directory: frontend/dist
# - Single-page app: Yes
# - GitHub Actions: Yes (optional, can configure manually)
# - Emulators: Auth, Firestore, Functions, Storage, Hosting

# Set up project aliases
firebase use --add   # Select curaa-dev, alias as 'dev'
firebase use --add   # Select curaa-prod, alias as 'prod'
firebase use dev     # Default to dev
```

### Step 5 — Frontend scaffolding

```bash
cd frontend

# Create Vite React app
npm create vite@latest . -- --template react

# Install dependencies
npm install firebase react-router-dom

# Install Tailwind CSS
npm install -D tailwindcss @tailwindcss/vite

# Configure Tailwind: add to vite.config.js
# import tailwindcss from '@tailwindcss/vite'
# plugins: [react(), tailwindcss()]

# Replace src/index.css with:
# @import "tailwindcss";

# Create the firebase config
mkdir -p src/firebase src/context src/hooks src/pages/auth src/pages/renter src/pages/manager src/components/layout src/components/property src/components/application src/components/ui src/utils
```

### Step 6 — Firebase config file

Create `frontend/src/firebase/config.js`:
```javascript
import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { getFunctions } from 'firebase/functions'

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
}

const app = initializeApp(firebaseConfig)

export const auth     = getAuth(app)
export const db       = getFirestore(app)
export const storage  = getStorage(app)
export const functions = getFunctions(app)
```

### Step 7 — Environment variables

Create `frontend/.env.local` (NEVER commit this file):
```bash
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=curaa-dev.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=curaa-dev
VITE_FIREBASE_STORAGE_BUCKET=curaa-dev.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_GOOGLE_MAPS_API_KEY=your-maps-key
```

Add to `.gitignore`:
```
.env.local
.env.*.local
```

### Step 8 — Functions setup

```bash
cd functions

# Install dependencies
npm install firebase-admin firebase-functions

# Verify functions/index.js exists (created by firebase init)
# Replace contents with the entry point from Section 6 of this doc
```

### Step 9 — Deploy Firestore indexes

Copy the indexes from Section 5 into `firestore.indexes.json`:
```json
{
  "indexes": [
    {
      "collectionGroup": "properties",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "city", "order": "ASCENDING" },
        { "fieldPath": "bedrooms", "order": "ASCENDING" },
        { "fieldPath": "rent", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "properties",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "managerId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "applications",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "managerId", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "submittedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "applications",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "renterId", "order": "ASCENDING" },
        { "fieldPath": "submittedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "savedProperties",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "userId", "order": "ASCENDING" },
        { "fieldPath": "savedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "messages",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "applicationId", "order": "ASCENDING" },
        { "fieldPath": "sentAt", "order": "ASCENDING" }
      ]
    }
  ]
}
```

```bash
firebase deploy --only firestore:indexes
```

### Step 10 — Install Firebase extensions

In the Firebase Console → Extensions:

| Extension | Purpose | Configuration |
|-----------|---------|---------------|
| **Trigger Email** | Watches `/mail` collection, sends via SendGrid | SendGrid API key; `/mail` collection; template IDs |
| **Resize Images** | Auto-resize uploaded photos to 800px + 400px | Trigger path: `/properties`; sizes: 800x800, 400x400 |
| **Delete User Data** | GDPR: cascading delete on account closure | Collections: users, applications, savedProperties, messages |

### Step 11 — Set custom claims (role assignment)

Create a helper Cloud Function or admin script:
```javascript
// functions/setRole.js — called once per user at registration
const admin = require('firebase-admin')

async function setUserRole(uid, role) {
  await admin.auth().setCustomUserClaims(uid, { role }) // 'renter' or 'manager'
}
```

### Step 12 — Run locally

```bash
# Terminal 1: Start emulators (from project root)
firebase emulators:start

# Terminal 2: Start frontend dev server
cd frontend
npm run dev

# Open http://localhost:5173
# Firebase Emulator UI at http://localhost:4000
```

### Step 13 — First deploy

```bash
# Build frontend
cd frontend && npm run build

# Deploy everything
cd .. && firebase deploy

# Or deploy selectively:
firebase deploy --only hosting
firebase deploy --only functions
firebase deploy --only firestore:rules
firebase deploy --only storage
```

---

## 11. Sprint Plan & Milestones

### Phase 1 — MVP (Weeks 1–16)

| Sprint | Weeks | Focus | Key deliverables | FR coverage |
|--------|-------|-------|-------------------|-------------|
| S1 | W1–2 | Setup & auth | Project + CI/CD; email/Google auth; role selection; ProtectedRoute/RoleRoute; Login/Register; AuthContext | FR-AUTH-01..05 |
| S2 | W3–4 | Listing (manager) | Property schema + storage rules; CreateListing; multi-photo upload w/ progress; Dashboard; EditListing; CRUD rules | FR-LIST-01..04 |
| S3 | W5–6 | Search & discovery | Search page + filter bar; real-time properties hook; PropertyCard/Grid; composite index; map pins (begin) | FR-SRCH-01..05 |
| S4 | W7–8 | Detail & saved | PropertyDetail + gallery/lightbox; map pin; save/unsave; SavedProperties; rules + index | FR-SAVE-01, FR-SRCH-04 |
| S5 | W9–10 | Application submit | Application schema (denorm managerId); ApplicationForm (pre-filled); submit → pending; new-app email; ApplicationStatus | FR-APP-01..04, FR-COMM-03 |
| S6 | W11–12 | Manager review | ApplicationInbox; ApplicantDetail; approve/decline; status-change email; auto-mark rented; resolve other pendings | FR-MGMT-01/02, FR-SCRN-01/02 |
| S7 | W13–14 | Messaging | Message schema; real-time MessageThread; send; new-message email; unread badges | FR-COMM-01..03 |
| S8 | W15–16 | QA, polish & beta | Mobile QA; all empty/error states; rules audit; backups; App Check; analytics events; seed 20 demo listings; user testing | NFR-*, SEC-* |

### Milestones

| Milestone | When | Outcome |
|-----------|------|---------|
| **M1** | End W4 | Manager registers, logs in, publishes a listing with photos, manages from dashboard |
| **M2** | End W8 | Renter searches by location, filters, views detail with gallery, saves favourites |
| **M3** | End W12 | Full end-to-end application loop with email notifications on every status change |
| **M4** | End W16 | Beta launch: secure, mobile-ready, observable; 100 properties / 500 users |

---

## 12. Gap Analysis — What Is Missing

### CRITICAL GAPS (must resolve before Sprint 1)

| # | Gap | Why it matters | Resolution |
|---|-----|---------------|------------|
| 1 | **No design system / UI kit** | Every sprint depends on consistent components; without this, developers reinvent buttons every time | Create a Tailwind-based design system in Phase 0: tokens (colors, spacing, typography), core components (Button, Input, Modal, Card, Badge, EmptyState, Toast), documented in Storybook or a `/docs` route |
| 2 | **No error monitoring / crash reporting** | Bugs in production will be invisible; users will churn silently | Add Sentry (free tier) or Firebase Crashlytics in Sprint 1; wrap App.jsx in ErrorBoundary |
| 3 | **No form validation library** | Every form (Register, CreateListing, Apply) will reinvent validation | Choose one: React Hook Form + Zod (recommended) or Formik + Yup; standardise across all forms |
| 4 | **No loading/skeleton states defined** | First-load experience will feel broken without visual feedback | Define skeleton components for PropertyCard, ApplicationCard, and detail views before Sprint 3 |
| 5 | **No `.env.example` or environment documentation** | New developers will be blocked immediately | Create `.env.example` with all required vars (empty values) and document where to get each key |

### HIGH-PRIORITY GAPS (resolve by Sprint 3)

| # | Gap | Resolution |
|---|-----|------------|
| 6 | **No image optimisation pipeline** | Install Resize Images extension (Step 10); serve 400px thumbnails on grids, 800px on detail; lazy-load with `loading="lazy"` |
| 7 | **No offline support** | Enable Firestore offline persistence for renter search path (`enablePersistence()`) |
| 8 | **No rate limiting on callable functions** | Add basic rate limiting in `searchProperties` (e.g., IP-based counter in Firestore or in-memory) to prevent abuse |
| 9 | **No accessibility baseline** | Add aria labels, keyboard navigation, focus management; audit with axe-core in Sprint 8; target WCAG 2.1 AA by Phase 2 |
| 10 | **No seed data script** | Create `seed/seedProperties.js` that populates 20 realistic demo listings via Admin SDK for beta testing |

### MEDIUM-PRIORITY GAPS (resolve by beta)

| # | Gap | Resolution |
|---|-----|------------|
| 11 | **No analytics event taxonomy document** | Create `docs/analytics-events.md` listing all events (search_performed, property_viewed, application_submitted, etc.) with parameter schemas, before Sprint 1 |
| 12 | **No Terms of Service / Privacy Policy** | Required for any app handling PII; draft before beta launch; link from registration flow |
| 13 | **No abuse reporting mechanism** | Add a "Report listing" button and a simple `/reports` collection for admin review before beta |
| 14 | **No manager onboarding flow** | Managers need guidance on creating their first listing; build a first-run checklist or guided flow by Sprint 2 |
| 15 | **No email template previews** | SendGrid templates should be reviewed/tested before Sprint 5 deploys the first email triggers |

### POST-MVP GAPS (Phase 2 backlog)

| # | Gap | Triggered by |
|---|-----|-------------|
| 16 | **No TypeScript** | Migrate to TypeScript when team grows or type bugs become a friction source |
| 17 | **No automated E2E tests** | Add Playwright or Cypress for critical-path E2E tests by Phase 2 |
| 18 | **No logging/observability dashboard** | Add Firebase Performance Monitoring + custom dashboards for funnel metrics |
| 19 | **No content moderation** | Photo and text moderation for listing content (consider Cloud Vision API for image safety) |
| 20 | **No notification preference centre** | Users need to control email frequency before messaging volume grows |
| 21 | **No data export/portability** | GDPR Article 20 requires data portability; build export-my-data before expanding to EU |
| 22 | **No disaster recovery drill** | Schedule and execute a Firestore restore drill before beta to validate the backup strategy |
| 23 | **No performance budget** | Define budgets: LCP < 2.5s, FID < 100ms, CLS < 0.1; measure with Lighthouse CI in pipeline |
| 24 | **No API versioning contract** | Document the versioning strategy (/api/v1/) and backward-compatibility rules before Phase 3 |
| 25 | **No multi-tenancy strategy** | Define tenant isolation model before any B2B or white-label discussions |

---

## 13. Testing Strategy

### Test pyramid

```
              ┌──────────┐
              │   E2E    │  Playwright (Phase 2)
              │  (few)   │  Critical path: register → list → search → apply → decide
              ├──────────┤
              │ Integr.  │  Firebase emulator-based tests
              │ (some)   │  Security rules, Cloud Functions
              ├──────────┤
              │   Unit   │  Vitest / Jest
              │  (many)  │  Utils, validators, formatters, hooks
              └──────────┘
```

### Security rule tests (MANDATORY before every deploy)

```bash
# Install test runner
npm install -D @firebase/rules-unit-testing

# Run rule tests against emulator
firebase emulators:exec "npm test" --only firestore
```

Test coverage must include:
- Renter cannot read another renter's application
- Manager cannot read applications for properties they don't own
- Only managers can create/edit properties
- Only the property's manager can upload photos
- Application status transitions are enforced
- Message access is scoped to application parties

### Frontend unit tests

```bash
# Install Vitest (Vite-native)
npm install -D vitest @testing-library/react @testing-library/jest-dom
```

Required coverage:
- `validators.js` — all form validation rules
- `formatters.js` — currency, date, address formatting
- `useAuth` — role-based routing logic
- Component rendering with mock data

---

## 14. Coding Conventions

### File naming
- Components: `PascalCase.jsx` (e.g., `PropertyCard.jsx`)
- Hooks: `camelCase.js` prefixed with `use` (e.g., `useProperties.js`)
- Firebase wrappers: `camelCase.js` (e.g., `properties.js`)
- Utils: `camelCase.js` (e.g., `formatters.js`)

### Component structure
```jsx
// 1. Imports (external → internal → styles)
import { useState, useEffect } from 'react'
import { useAuth } from '../../hooks/useAuth'
import Button from '../ui/Button'

// 2. Component (named export preferred for tree-shaking)
export function PropertyCard({ property, onSave }) {
  // 3. Hooks first
  const { user } = useAuth()
  const [saved, setSaved] = useState(false)

  // 4. Effects
  useEffect(() => { /* ... */ }, [])

  // 5. Handlers
  const handleSave = async () => { /* ... */ }

  // 6. Early returns (loading, error, empty)
  if (!property) return <EmptyState message="Property not found" />

  // 7. Render
  return (
    <div className="rounded-lg border border-gray-200 overflow-hidden">
      {/* ... */}
    </div>
  )
}
```

### Tailwind conventions
- Mobile-first: write base classes, then `md:`, then `lg:`
- Colour palette: define in `tailwind.config.js` → use semantic names (`primary`, `accent`, `danger`)
- No arbitrary values in production code: use the design system tokens
- Dark mode: prepare with `dark:` variants but don't ship until Phase 2

### Git conventions
- Branch naming: `feat/FR-AUTH-01-login`, `fix/property-card-overflow`, `chore/update-deps`
- Commit messages: conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`)
- PR template: summary, FR/bug reference, screenshots (mobile + desktop), test instructions
- No direct commits to `main`; all changes via reviewed PR

---

## 15. Environment Variables

### Frontend (`frontend/.env.local`)

| Variable | Source | Required |
|----------|--------|----------|
| `VITE_FIREBASE_API_KEY` | Firebase Console → Project settings → Web app | Yes |
| `VITE_FIREBASE_AUTH_DOMAIN` | Same location | Yes |
| `VITE_FIREBASE_PROJECT_ID` | Same location | Yes |
| `VITE_FIREBASE_STORAGE_BUCKET` | Same location | Yes |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Same location | Yes |
| `VITE_FIREBASE_APP_ID` | Same location | Yes |
| `VITE_GOOGLE_MAPS_API_KEY` | GCP Console → Credentials | Yes (Sprint 3+) |

### GitHub Actions Secrets

| Secret | Purpose |
|--------|---------|
| `FIREBASE_API_KEY` | Build-time env var |
| `FIREBASE_AUTH_DOMAIN` | Build-time env var |
| `FIREBASE_PROJECT_ID` | Build-time env var |
| `FIREBASE_STORAGE_BUCKET` | Build-time env var |
| `FIREBASE_MESSAGING_SENDER_ID` | Build-time env var |
| `FIREBASE_APP_ID` | Build-time env var |
| `FIREBASE_SERVICE_ACCOUNT` | JSON key for deployment |

### Functions (`functions/.env` or Firebase config)

SendGrid API key and template IDs are configured through the Trigger Email extension in the Firebase Console, not in code.

---

## 16. Deployment & CI/CD

### GitHub Actions workflow (`.github/workflows/deploy.yml`)

```yaml
name: Deploy to Firebase
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20

      # Install and build frontend
      - run: npm ci && npm run build
        working-directory: frontend
        env:
          VITE_FIREBASE_API_KEY: ${{ secrets.FIREBASE_API_KEY }}
          VITE_FIREBASE_AUTH_DOMAIN: ${{ secrets.FIREBASE_AUTH_DOMAIN }}
          VITE_FIREBASE_PROJECT_ID: ${{ secrets.FIREBASE_PROJECT_ID }}
          VITE_FIREBASE_STORAGE_BUCKET: ${{ secrets.FIREBASE_STORAGE_BUCKET }}
          VITE_FIREBASE_MESSAGING_SENDER_ID: ${{ secrets.FIREBASE_MESSAGING_SENDER_ID }}
          VITE_FIREBASE_APP_ID: ${{ secrets.FIREBASE_APP_ID }}

      # Install functions deps
      - run: npm ci
        working-directory: functions

      # Run tests (security rules + unit)
      - run: npm test
        working-directory: functions

      # Deploy
      - uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: ${{ secrets.GITHUB_TOKEN }}
          firebaseServiceAccount: ${{ secrets.FIREBASE_SERVICE_ACCOUNT }}
          channelId: live
          projectId: ${{ secrets.FIREBASE_PROJECT_ID }}
```

### Environments

| Environment | Purpose | Deploy trigger |
|-------------|---------|---------------|
| **Local** | Development with Firebase Emulators | `firebase emulators:start` |
| **Dev** | Integration testing | Push to `develop` branch |
| **Staging** | Pre-production mirror | Push to `staging` branch |
| **Production** | Live users | Push to `main` branch |

---

## 17. Compliance & Legal Guardrails

### Fair Housing Act (FHA)
- No discriminatory listing content (enforced by content guidelines + moderation)
- No discriminatory filters or ad targeting
- Screening criteria applied consistently; decisions documented with reasons
- Human-in-the-loop for all accept/reject decisions
- Audit trail on every screening and decision event

### Privacy (GDPR/CCPA-aligned)
- Collect minimum necessary PII
- Data-subject access and deletion rights (Delete User Data extension handles cascading deletion)
- Consent capture at registration
- Configurable data retention
- No sharing renter data with third parties for advertising

### Algorithmic pricing (DOJ RealPage settlement implications)
- No aggregation of non-public competitor data
- No training models on active lease or forward-looking data from unaffiliated properties
- Any pricing feature is opt-in, jurisdiction-aware, and uses only manager's own + public data
- Feature disabled in jurisdictions with restrictions (e.g., New York, Berkeley)

### Payment compliance (Phase 2)
- PCI DSS compliance via certified processor (Stripe); CURAA never touches card data
- PII tokenization for any stored payment references

---

## 18. Risk Register

| Risk | Impact | Likelihood | Mitigation |
|------|--------|-----------|------------|
| Cold-start liquidity (no listings ↔ no renters) | High | High | Seed demo listings; one metro; recruit managers first; concierge onboarding |
| Application-funnel friction | High | Medium | Pre-fill from profile; instrument funnel; iterate on weakest step |
| Fair-housing compliance failure | High | Medium | Consistent criteria, human-in-the-loop, audit trails, disparate-impact testing |
| Serverless cold-start latency | Medium | Medium | Functions v2 min-instances=1 for critical paths; migrate hot paths in Phase 3 |
| Firestore cost at scale | Medium | Medium | Pagination (limit 20/page); monitor in Console; cache hot reads |
| Security rule gaps | High | Medium | Rule unit tests in CI; full audit before each release; pen testing |
| Photo storage costs | Medium | Low | Auto-resize; max 8 per listing; CDN caching |
| Email deliverability | Medium | Medium | Verify SendGrid domain day one; monitor bounce rate |
| Scope creep delays beta | High | Medium | Strict MoSCoW; defer R2/R3; vertical-slice scope control |
| Listing fraud erodes trust | High | Medium | Manager verification; reporting; moderation; verified-listing signals |

---

## 19. Architecture Evolution Triggers

The single decision table for when to upgrade each component. Reviewed at each phase boundary.

| Component | Current (MVP) | Upgrade to | Trigger | Phase |
|-----------|--------------|-----------|---------|-------|
| Search (geo) | City filter | Radius / geo search (GeoFirestore) | Renter feedback: city too coarse | 2 |
| Search (text) | Field filters | Elasticsearch + full-text | > ~500 properties / relevance complaints | 3 |
| Data | Firestore | + PostgreSQL for transactions/reporting | Complex joins/reporting needs | 3 |
| Compute | Cloud Functions | Microservices + API gateway | Hot-path scaling / cold-start UX impact | 3 |
| Notifications | Email only | + SMS + push | Engagement needs real-time nudges | 2 |
| Region | Single region | Multi-region active-active | Latency SLAs / DR requirements | 3 |
| Screening | Structured manual | API verification + automated checks | Validated demand + compliant provider | 2–3 |
| Media | Storage + resize | + CDN + serverless processing | Media volume / delivery latency | 2–3 |

**Migration rule:** Use the strangler pattern. Route a slice of traffic to the new component, verify parity and metrics, then cut over. Each move is independently reversible.

---

## 20. Companion Documents

| Document | Pages | Contains |
|----------|-------|----------|
| **CURAA_PRD.docx** | 13 | Vision, market opportunity, personas, goals/KPIs, scope/MoSCoW, capability map, feature epics, monetisation, competitive positioning, compliance stance |
| **CURAA_SRS.docx** | 15 | Numbered functional requirements (FR-*), NFRs, architecture (MVP + target), data model, API specs, security, compliance, integration requirements, traceability |
| **CURAA_Implementation_Plan.docx** | 10 | Delivery strategy, 16-week sprint plan, milestones, Phase 0–4 roadmap, team model, cross-cutting workstreams, risk register, evolution triggers, governance gates |
| **Property_Management_Platform__Software_Requirements__Architecture.pdf** | 16 | Original enterprise-grade SRD: full requirement IDs (REQ-R-*, REQ-PM-*, REQ-ADM-*), microservices architecture, PostgreSQL schema, API specs, AWS deployment architecture |
| **propertyrentalmvpplan_md.pdf** | 31 | Original MVP build plan: Firebase + React stack, Firestore collections, security rules, Cloud Functions code, frontend structure, sprint plan, environment setup, extension list, indexes, learning metrics |

---

## Quick Reference Card

```
Start dev:        firebase emulators:start && cd frontend && npm run dev
Run tests:        cd functions && npm test
Deploy:           cd frontend && npm run build && cd .. && firebase deploy
Deploy hosting:   firebase deploy --only hosting
Deploy functions: firebase deploy --only functions
Deploy rules:     firebase deploy --only firestore:rules,storage
View emulator UI: http://localhost:4000
View app:         http://localhost:5173
```

---

*This file is the project's source of truth. When in doubt, follow CLAUDE.md. When CLAUDE.md conflicts with generated code, CLAUDE.md wins. Update this file when architecture decisions change.*
