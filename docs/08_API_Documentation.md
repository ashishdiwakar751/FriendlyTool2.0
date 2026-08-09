# FriendlyTool - API Documentation

Version: 1.0

Base URL

/api/v1

Response Format

{
  "success": true,
  "message": "",
  "data": {},
  "errors": null
}

---

# Authentication

POST /auth/register

POST /auth/login

POST /auth/google

POST /auth/logout

POST /auth/forgot-password

POST /auth/reset-password

GET /auth/profile

PUT /auth/profile

DELETE /auth/profile

---

# User

GET /users/me

PUT /users/me

DELETE /users/me

GET /users/history

GET /users/files

GET /users/notifications

PUT /users/theme

PUT /users/language

---

# PDF APIs

POST /pdf/merge

POST /pdf/split

POST /pdf/compress

POST /pdf/pdf-to-jpg

POST /pdf/jpg-to-pdf

GET /pdf/history

DELETE /pdf/history/:id

---

# Image APIs

POST /image/compress

POST /image/resize

POST /image/crop

GET /image/history

DELETE /image/history/:id

---

# AI APIs

POST /ai/resume-analyzer

GET /ai/history

DELETE /ai/history/:id

---

# File APIs

POST /files/upload

GET /files/:id

DELETE /files/:id

GET /files/download/:id

---

# Feedback APIs

POST /feedback

GET /feedback

DELETE /feedback/:id

---

# Admin APIs

POST /admin/login

GET /admin/dashboard

GET /admin/users

GET /admin/user/:id

PUT /admin/user/block/:id

DELETE /admin/user/:id

GET /admin/tools

PUT /admin/tool/:id

GET /admin/files

DELETE /admin/file/:id

GET /admin/logs

GET /admin/analytics

GET /admin/settings

PUT /admin/settings

---

# Notification APIs

GET /notifications

PUT /notifications/read/:id

DELETE /notifications/:id

---

# Health Check

GET /health

Response

{
  "status":"OK"
}

---

# Status Codes

200 Success

201 Created

400 Bad Request

401 Unauthorized

403 Forbidden

404 Not Found

409 Conflict

422 Validation Error

429 Too Many Requests

500 Internal Server Error

---

# Authentication

Bearer JWT Token

Authorization:

Bearer <token>

---

# Validation

- File Type Validation
- File Size Validation
- Request Validation
- Zod Validation
- MongoDB Validation

---

# API Versioning

/api/v1

Future

/api/v2

/api/v3