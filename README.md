# ⚡ FriendlyTool 2.0 — Enterprise-Grade AI-Powered PDF & Image Processing SaaS Platform

<div align="center">

![FriendlyTool Banner](https://img.shields.io/badge/FriendlyTool-v2.0-blueviolet?style=for-the-badge&logo=rocket)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)

<p align="center">
  <b>A ultra-fast, high-performance, modular, and privacy-first SaaS ecosystem for document intelligence, image manipulation, PDF wizardry, and AI-powered document interactions.</b>
</p>

[Key Features](#-key-features) •
[Architecture](#-system-architecture) •
[Tech Stack](#-technology-stack) •
[Quick Start](#-quick-start--installation) •
[API Docs](#-api-endpoints-overview) •
[Deployment](#-deployment)

---

</div>

## 🌟 Overview

**FriendlyTool 2.0** is an enterprise-level, full-stack SaaS platform designed to transform how users handle files, images, and documents. Built with a decoupled **Client-Server Architecture** using modern **TypeScript**, **React 18**, **Express.js**, **Mongoose**, **Sharp**, and **PDF-Lib**, it delivers blistering fast file processing alongside cutting-edge AI capabilities.

Whether you need to merge complex PDFs, remove image backgrounds using AI, perform optical character recognition (OCR), encrypt sensitive documents, or chat directly with heavy PDF files using generative AI — **FriendlyTool handles it all effortlessly.**

---

## 🔥 Key Features

### 📄 PDF Manipulation & Conversion Suite
- **Merge & Split**: Seamlessly combine multiple PDFs or split document pages by custom ranges.
- **Compression Engine**: Reduce PDF file sizes drastically while maintaining maximum visual fidelity.
- **Page Operations**: Rotate, reorder, delete specific pages, or extract content effortlessly.
- **Format Converter**: Bi-directional conversion between PDF, Microsoft Word (`.docx`), Excel (`.xlsx`), PowerPoint (`.pptx`), and Images (`.png`, `.jpg`, `.webp`).
- **Watermarking**: Stamp text or image watermarks with precise positioning, rotation, and opacity control.

### 🖼️ Advanced Image Processing Toolkit
- **AI Background Removal & Change**: Remove or swap background scenes automatically with precision edge detection.
- **High-Performance Resizing & Cropping**: Instant width/height scaling using `Sharp` high-speed native bindings.
- **Image Compression & Format Conversion**: Multi-format support including PNG, JPEG, WebP, AVIF, and TIFF.
- **Image Upscaling & Enhancement**: Enhance image resolution and quality using AI filters.

### 🤖 Generative AI & Document Intelligence
- **Chat with PDF (RAG)**: Ask contextual questions and get instant, referenced answers from uploaded PDFs.
- **AI PDF Summarizer**: Generate bulleted executive summaries, abstract key points, and actionable insights.
- **Multi-Lingual Translator**: Translate entire documents while retaining paragraph formatting.
- **Quiz & Flashcard Generator**: Automatically convert study notes or textbooks into interactive quizzes.
- **Explainer & Study Notes**: Simplifies complex technical documents into plain-English explanations.

### 🔍 OCR (Optical Character Recognition) Engine
- **Image-to-Text OCR**: Extract editable text from images, scans, and screenshots.
- **Searchable PDF Generator**: Convert scanned flat PDFs into fully searchable, selectable PDF documents.

### 🔐 Security, Encryption & Redaction
- **Bank-Grade PDF Lock**: Protect files with AES 256-bit password encryption.
- **PDF Unlock**: Remove password protection with proper authorization credentials.
- **Digital Signatures**: Apply digital signatures and verify document authenticity.
- **Sensitive Data Redaction**: Black-out confidential information (SSN, emails, signatures) permanently.

### 💼 SaaS Ecosystem & Management
- **Authentication & Security**: Secure JWT authentication, cookie management, and password hashing (`bcrypt`).
- **User Dashboard & History**: Real-time tracking of file processing history and cloud download links.
- **Monetization & Billing**: Tier-based plan management (Free / Pro / Enterprise) with rate limiting.
- **Admin Control Panel**: Comprehensive system analytics, user management, and health metrics.

---

## 🏗 System Architecture

FriendlyTool follows a scalable, event-resilient, decoupled architecture:

```mermaid
graph TD
    User([👤 Client / Browser]) <--> |REST API / JSON / Multipart| ViteClient[💻 React 18 + Redux Client]
    ViteClient <--> |HTTPS / CORS / Auth Headers| ExpressServer[⚡ Express.js + TS Server]
    
    subgraph "Server Core (Express.js Gateway)"
        ExpressServer --> AuthMid[🔐 JWT & Rate Limit Middleware]
        AuthMid --> ZodVal[🛡️ Zod Input Validation]
        ZodVal --> ControllerRouter[🚦 API Routers /v1]
    end
    
    subgraph "Processing Engines"
        ControllerRouter --> SharpEngine[🖼️ Sharp Image Processor]
        ControllerRouter --> PDFEngine[📄 PDF-Lib / PDF Engine]
        ControllerRouter --> AIEngine[🤖 AI & OCR Engine]
    end

    subgraph "Storage & Cloud Services"
        SharpEngine --> Cloudinary[☁️ Cloudinary Storage]
        PDFEngine --> LocalTemp[📁 Secure Temp Buffer]
        ControllerRouter --> MongoDB[(🍃 MongoDB Atlas Database)]
    end
```

---

## 💻 Technology Stack

| Layer | Technology | Key Libraries / Frameworks |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite | Redux Toolkit, Framer Motion, TailwindCSS, Monaco Editor, Lucide Icons, Recharts |
| **Backend Router** | Node.js, Express.js, TypeScript | Zod Validation, Helmet, Rate Limiter, Cookie Parser, Compression |
| **Database** | MongoDB | Mongoose ODM |
| **Processing** | C++ Native Bindings | `Sharp` (Image Processing), `pdf-lib` (PDF Processing) |
| **Media Storage** | Cloudinary | Multer (Streaming Uploads) |
| **Testing** | Vitest | Testing Library, Supertest, Vitest Coverage V8 |
| **Deployment** | Render & Vercel | Render (`render.yaml`), Vercel (`vercel.json`) |

---

## 📁 Project Structure

```
FriendlyTool/
├── client/                      # Frontend Application (React 18 + Vite + Redux)
│   ├── src/
│   │   ├── components/          # Reusable UI Components
│   │   ├── features/            # Feature modules (admin, ai, auth, pdf, image, billing)
│   │   ├── hooks/               # Custom React Hooks
│   │   ├── routes/              # Client-side Routing
│   │   ├── services/            # API Services & Axios Interceptors
│   │   └── store/               # Redux Toolkit Global State
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
│
├── server/                      # Backend Application (Node.js + Express + TypeScript)
│   ├── src/
│   │   ├── config/              # Environment & Service Configs
│   │   ├── controllers/         # HTTP Request Handlers
│   │   ├── database/            # MongoDB Connection Setup
│   │   ├── middlewares/         # Auth, Error Handling, Rate Limiting
│   │   ├── models/              # Mongoose Data Schemas
│   │   ├── modules/             # Core Functional Modules
│   │   │   ├── ai/              # AI Processing logic (Summarize, Chat, Quiz)
│   │   │   ├── auth/            # Authentication & JWT Handling
│   │   │   ├── image/           # Image Tools (Resize, Crop, BG Remove, Format)
│   │   │   ├── pdf/             # PDF Tools (Merge, Split, Watermark, Compress)
│   │   │   └── user/            # User Profile & History management
│   │   ├── routes/              # Express API Routes (/api/v1)
│   │   ├── services/            # Business & Processing Logic
│   │   ├── validators/          # Zod Schema Validators
│   │   └── server.ts            # Main HTTP Server Entrypoint
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
│
├── render.yaml                  # Infrastructure-as-Code for Render Deployment
└── README.md                    # Project Documentation
```

---

## 🚀 Quick Start & Installation

### Prerequisites
Make sure you have the following installed on your machine:
- **Node.js**: `v18.x` or `v20.x` higher
- **npm** or **yarn** or **pnpm**
- **MongoDB**: Local instance or MongoDB Atlas Connection String
- **Cloudinary Account**: For cloud media storage (Optional for pure local buffer processing)

---

### 1️⃣ Clone the Repository
```bash
git clone https://github.com/ashishdiwakar751/FriendlyTool2.0.git
cd FriendlyTool2.0
```

---

### 2️⃣ Backend Setup (`server`)

1. **Navigate to the server directory:**
   ```bash
   cd server
   ```

2. **Install backend dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file inside the `server/` directory:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/friendlytool
   JWT_SECRET=your_super_secret_jwt_key_here
   JWT_EXPIRES_IN=7d
   CORS_ORIGIN=http://localhost:5173
   
   # Cloudinary Credentials (Optional)
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   ```

4. **Run Backend in Development Mode:**
   ```bash
   npm run dev
   ```
   The backend server will start at `http://localhost:5000`.

---

### 3️⃣ Frontend Setup (`client`)

1. **Open a new terminal and navigate to client:**
   ```bash
   cd client
   ```

2. **Install frontend dependencies:**
   ```bash
   npm install
   ```

3. **Configure Frontend Environment:**
   Create a `.env` file inside `client/`:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api/v1
   ```

4. **Start Vite Dev Server:**
   ```bash
   npm run dev
   ```
   Access the web app at `http://localhost:5173`.

---

## 📡 API Endpoints Overview

The backend exposes structured RESTful JSON API endpoints under `/api/v1`:

| Category | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **System** | `GET` | `/health` | Server health, memory, and uptime status |
| **Auth** | `POST` | `/api/v1/auth/register` | Register new user account |
| **Auth** | `POST` | `/api/v1/auth/login` | Authenticate user & return JWT |
| **PDF** | `POST` | `/api/v1/pdf/merge` | Merge multiple uploaded PDF files |
| **PDF** | `POST` | `/api/v1/pdf/split` | Split PDF file into custom page ranges |
| **PDF** | `POST` | `/api/v1/pdf/compress` | Compress PDF file size |
| **Image** | `POST` | `/api/v1/image/compress` | High-speed image compression via Sharp |
| **Image** | `POST` | `/api/v1/image/bg-remove` | Remove background from image using AI |
| **AI** | `POST` | `/api/v1/ai/summarize` | Summarize uploaded PDF content |
| **AI** | `POST` | `/api/v1/ai/chat` | Interactive Q&A chat over document |
| **OCR** | `POST` | `/api/v1/ocr/pdf-ocr` | Perform OCR on scanned PDF |
| **Security**| `POST` | `/api/v1/security/lock` | Encrypt PDF with AES password |

---

## 🧪 Testing & Quality Control

Both backend and frontend are tested using **Vitest** for extreme speed and precision.

### Running Backend Tests
```bash
cd server
npm run test
npm run test:coverage
```

### Running Frontend Tests
```bash
cd client
npm run test
npm run test:coverage
```

---

## 🌐 Production Deployment

### Backend Deployment (Render)
FriendlyTool includes a ready-to-use `render.yaml` specification for zero-config deployment on Render:

1. Connect your GitHub repository (`FriendlyTool2.0`) to **Render**.
2. Render will automatically detect `render.yaml` and create the `friendlytool-server` web service.
3. Configure environment variables in the Render Dashboard (`MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`).

---

## 🔐 Security & Privacy First

- 🚫 **Zero File Retention**: Uploaded files processed in temporary memory buffers are automatically wiped after execution.
- 🔒 **Encrypted Connections**: All communications require SSL/TLS in production environments.
- 🛡️ **Rate Limiting & Protection**: Protected against brute-force attacks and DDOS via `express-rate-limit` and `helmet`.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!  
Feel free to check out the [Issues Page](https://github.com/ashishdiwakar751/FriendlyTool2.0/issues).

---

<div align="center">

Made with ❤️ by **Ashish Diwakar** and the **FriendlyTool Community**

⭐ **Star this repository if you find it useful!** ⭐

</div>
