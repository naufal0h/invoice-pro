# InvoicePro - Implementation TODO

## Phase 1: Project Setup
- [ ] Create project structure (frontend + backend in one folder)
- [ ] Set up root package.json with concurrent scripts
- [ ] Configure backend Express server
- [ ] Configure frontend Vite + React

## Phase 2: Backend Development
- [ ] Create dataStore.js with in-memory database
- [ ] Implement authentication (JWT, bcrypt)
- [ ] Create middleware (auth, role-based access)
- [ ] Implement controllers and routes
- [ ] Organizations API
- [ ] Users API (register, login)
- [ ] Clients API (CRUD)
- [ ] Invoices API (CRUD with calculations)
- [ ] Invoice Items API
- [ ] Payments API
- [ ] Dashboard Analytics API

## Phase 3: Frontend Development
- [ ] Set up React with Vite
- [ ] Create authentication context
- [ ] Build Login/Register pages
- [ ] Build Dashboard page
- [ ] Build Clients management page
- [ ] Build Invoices management page
- [ ] Build Invoice creation/editing
- [ ] Build Payments recording
- [ ] Implement PDF generation

## Phase 4: Integration & Testing
- [ ] Connect frontend to backend API
- [ ] Test all features
- [ ] Verify multi-tenant data isolation

## Tech Stack
- Frontend: React + Vite + TailwindCSS
- Backend: Express.js
- Auth: JWT (httpOnly cookies)
- Data: In-memory storage (demo)
