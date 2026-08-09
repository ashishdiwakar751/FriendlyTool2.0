# FriendlyTool - System Architecture

Version: 1.0

---

# 1. Architecture Pattern

FriendlyTool follows a Modular Monolith Architecture.

Reason:
- Easy to develop
- Easy to deploy
- Easy to maintain
- Easy to scale
- Future migration to Microservices possible

---

# 2. High-Level Architecture

                User
                  │
                  ▼
        React + Vite Frontend
                  │
          HTTPS REST API
                  │
        Express.js Backend
                  │
      ┌───────────┼────────────┐
      │           │            │
      ▼           ▼            ▼
 Authentication PDF Engine Image Engine
                  │
                  ▼
              AI Engine
                  │
                  ▼
            MongoDB Atlas
                  │
                  ▼
             Cloudinary

---

# 3. Frontend Modules

- Landing Page
- Authentication
- Dashboard
- PDF Tools
- Image Tools
- AI Tools
- History
- Profile
- Settings
- Admin Panel

---

# 4. Backend Modules

- Auth Module
- User Module
- PDF Module
- Image Module
- AI Module
- History Module
- Admin Module
- Analytics Module

---

# 5. Backend Folder Structure

server/

controllers/

services/

routes/

middlewares/

models/

validators/

utils/

config/

jobs/

logs/

uploads/

temp/

---

# 6. Frontend Folder Structure

client/

components/

pages/

layouts/

hooks/

services/

utils/

assets/

contexts/

types/

constants/

---

# 7. Processing Flow

Upload

↓

Validation

↓

Controller

↓

Service

↓

Tool Engine

↓

Output File

↓

History

↓

Delete Temporary Files

↓

Return Download Link

---

# 8. Security

- JWT Authentication
- bcrypt Password Hashing
- Helmet
- CORS
- Rate Limiting
- Input Validation
- File Validation
- Secure Headers
- Environment Variables
- Activity Logging

---

# 9. Database Collections

Users

Files

History

Feedback

Logs

Admins

Settings

---

# 10. External Services

MongoDB Atlas

Cloudinary

Google Gemini API

Render

Vercel

GitHub

---

# 11. Scalability Rules

Every tool must have:

- Route
- Controller
- Service
- Validation
- UI Page

Common functionality must always be reusable.

---

# 12. Coding Standards

- TypeScript Everywhere
- No Duplicate Code
- Reusable Components
- Reusable Services
- Proper Error Handling
- Logging
- Validation
- Clean Folder Structure