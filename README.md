# SignFlow - Secure PDF Signing Platform

A production-ready PDF signing SaaS application built with FastAPI, React, TypeScript, and PostgreSQL. Features include secure document upload, signature placement, audit trails, and public signing links.

## ✨ Features

- **🔐 Secure Authentication**: JWT-based auth with refresh tokens, email verification, and password reset
- **📄 PDF Management**: Upload, view, and manage PDF documents with page navigation and zoom
- **✍️ Signature Collection**: Multiple signature types (draw, type, upload image)
- **🔗 Secure Signing Links**: Generate time-limited, token-based signing URLs
- **📊 Audit Trails**: Complete activity logging for compliance
- **🎨 Modern UI**: Clean, responsive design with dark mode support
- **🐳 Production Ready**: Docker Compose setup for easy deployment

## 🏗️ Architecture

### Backend (FastAPI)
- **Clean Architecture**: Separated layers for API, services, and repositories
- **Async Support**: Full async/await with SQLAlchemy 2.0
- **Security**: bcrypt password hashing, JWT tokens, rate limiting
- **File Handling**: Secure PDF upload with size validation
- **PDF Processing**: PyPDF2 and ReportLab for signature embedding

### Frontend (React + TypeScript)
- **Modern Stack**: Vite, React 18, TypeScript, TailwindCSS
- **State Management**: Zustand for auth, React Query for server state
- **UI Components**: Custom ShadCN-inspired component library
- **PDF Viewer**: react-pdf with custom signature placement
- **Animations**: Framer Motion for smooth transitions

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 20+ (for local development)
- Python 3.11+ (for local development)

### Using Docker Compose (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd signflow
   ```

2. **Start all services**
   ```bash
   docker-compose up -d
   ```

3. **Access the application**
   - Frontend: http://localhost
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

### Local Development

#### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Setup environment
cp .env.example .env
# Edit .env with your configuration

# Run migrations
alembic upgrade head

# Start server
uvicorn app.main:app --reload
```

#### Frontend
```bash
cd frontend
npm install

# Setup environment
cp .env.example .env

# Start development server
npm run dev
```

## 📁 Project Structure

```
signflow/
├── backend/
│   ├── app/
│   │   ├── api/              # API routes
│   │   ├── auth/             # Authentication & security
│   │   ├── core/             # Config, database, logging
│   │   ├── models/           # SQLAlchemy models
│   │   ├── schemas/          # Pydantic schemas
│   │   ├── services/         # Business logic
│   │   └── main.py           # Application entry
│   ├── alembic/              # Database migrations
│   ├── tests/                # Pytest test suite
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/       # UI components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── layouts/          # Page layouts
│   │   ├── pages/            # Route pages
│   │   ├── services/         # API services
│   │   ├── store/            # Zustand stores
│   │   └── lib/              # Utilities
│   ├── Dockerfile
│   └── package.json
└── docker-compose.yml
```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
DATABASE_URL=postgresql+asyncpg://user:pass@localhost/dbname
REDIS_URL=redis://localhost:6379/0
SECRET_KEY=your-secret-key
FRONTEND_URL=http://localhost:5173
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

#### Frontend (.env)
```env
VITE_API_URL=http://localhost:8000/api/v1
```

## 🧪 Testing

### Backend Tests
```bash
cd backend
pytest
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Authenticate user
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout user
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password with token

### Document Endpoints
- `POST /api/v1/documents/upload` - Upload PDF
- `GET /api/v1/documents` - List user documents
- `GET /api/v1/documents/{id}` - Get document details
- `DELETE /api/v1/documents/{id}` - Delete document
- `GET /api/v1/documents/{id}/download` - Download PDF
- `POST /api/v1/documents/{id}/signing-link` - Create signing link
- `GET /api/v1/documents/{id}/audit` - Get audit logs

### Signing Endpoints (Public)
- `GET /api/v1/sign/{token}` - Get document for signing
- `POST /api/v1/sign/{token}` - Submit signature

## 🔒 Security Features

- **Password Security**: bcrypt hashing with salt
- **JWT Tokens**: Short-lived access tokens, long-lived refresh tokens
- **Rate Limiting**: Configurable per-endpoint rate limits
- **File Validation**: Strict MIME type and size checking
- **Secure URLs**: Cryptographically random signing tokens
- **CORS Protection**: Configured for specific origins
- **Audit Logging**: Complete action history with IP tracking

## 🚀 Deployment

### Production Checklist

1. **Environment Variables**
   - Change `SECRET_KEY` to a strong random value
   - Set `DEBUG=false`
   - Configure production database URL
   - Setup SMTP for email notifications

2. **SSL/TLS**
   - Use HTTPS in production
   - Configure SSL certificates
   - Update `FRONTEND_URL` to HTTPS

3. **Database**
   - Use managed PostgreSQL service
   - Enable automated backups
   - Configure connection pooling

4. **File Storage**
   - Use cloud storage (S3, GCS) for uploads
   - Configure CDN for file delivery
   - Implement virus scanning

5. **Monitoring**
   - Setup structured logging
   - Configure error tracking (Sentry)
   - Monitor application metrics

### Docker Production Build
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## 📝 License

MIT License - see LICENSE file for details

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📧 Support

For support, email support@signflow.io or open an issue on GitHub.

---

Built with ❤️ using FastAPI and React