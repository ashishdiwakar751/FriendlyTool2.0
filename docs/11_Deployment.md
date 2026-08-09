# FriendlyTool - Deployment Guide

Version: 1.0

---

# Deployment Overview

Frontend
→ Vercel

Backend
→ Render

Database
→ MongoDB Atlas

Image Storage
→ Cloudinary

Source Code
→ GitHub

Domain
→ Namecheap (Future)

SSL
→ Automatic HTTPS

---

# Production Architecture

User

↓

Cloudflare (Future)

↓

Vercel (Frontend)

↓

Render (Backend)

↓

MongoDB Atlas

↓

Cloudinary

↓

Gemini API

---

# Frontend Deployment

Platform

Vercel

Steps

1. Connect GitHub Repository

2. Select client folder

3. Configure Environment Variables

4. Deploy

Required Variables

VITE_API_URL

VITE_GOOGLE_CLIENT_ID

---

# Backend Deployment

Platform

Render

Steps

1. Connect GitHub Repository

2. Select server folder

3. Configure Build Command

npm install

4. Configure Start Command

npm start

5. Add Environment Variables

6. Deploy

---

# Database

Platform

MongoDB Atlas

Configuration

- Production Cluster
- IP Whitelist
- Database User
- Strong Password
- Backup Enabled

---

# Cloudinary

Store

- User Profile Images
- Uploaded Files
- Processed Files

Configuration

- Cloud Name
- API Key
- API Secret

---

# Gemini API

Used For

- Resume Analyzer
- Future AI Features

Configuration

GEMINI_API_KEY

---

# Environment Variables

Frontend

VITE_API_URL

VITE_GOOGLE_CLIENT_ID

Backend

PORT

NODE_ENV

MONGODB_URI

JWT_SECRET

GOOGLE_CLIENT_ID

GOOGLE_CLIENT_SECRET

CLOUDINARY_CLOUD_NAME

CLOUDINARY_API_KEY

CLOUDINARY_API_SECRET

GEMINI_API_KEY

---

# Production Checklist

✓ HTTPS Enabled

✓ Environment Variables Added

✓ Database Connected

✓ Cloudinary Connected

✓ Gemini Connected

✓ CORS Configured

✓ Helmet Enabled

✓ Rate Limiter Enabled

✓ Compression Enabled

✓ Error Logging Enabled

✓ Security Headers Enabled

---

# Monitoring

Monitor

- API Response Time
- Server CPU
- Memory Usage
- Storage Usage
- Error Logs

---

# Backup Strategy

GitHub

↓

MongoDB Backup

↓

Cloudinary Backup

↓

Environment Variables Backup

---

# Release Strategy

Development

↓

Testing

↓

Staging (Future)

↓

Production

---

# Versioning

v1.0

Core Platform

v2.0

Advanced Tools

v3.0

Enterprise Features

---

# Deployment Rules

- Never deploy without testing.
- Never expose secrets.
- Always use HTTPS.
- Monitor production logs.
- Rollback immediately if deployment fails.