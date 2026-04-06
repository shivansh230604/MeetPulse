# NeatPulse - Organizer & Seeker Platform

A full-stack application connecting Organizers and Seekers through dynamic forms.

## Project Structure

```
NeatPulse/
├── backend/              # FastAPI Backend
│   ├── server.py        # Main server file
│   ├── requirements.txt # Python dependencies
│   ├── .env            # Environment variables
│   └── API_DOCUMENTATION.md
├── frontend/            # React Frontend
│   ├── src/            # Source code
│   ├── public/         # Static files
│   ├── package.json    # Node dependencies
│   └── .env           # Environment variables
└── README.md          # This file
```

## Features

### Backend
- JWT-based authentication
- MongoDB database
- 18 RESTful API endpoints
- File upload support
- Notifications system
- Dashboard statistics

### Frontend
- React 19 with React Router
- Tailwind CSS + shadcn/ui components
- Two separate modules (Organizer & Seeker)
- Protected routes
- Real-time notifications
- Form management & submissions

## Setup Instructions

### Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Update `.env` file with your MongoDB URL:
   ```
   MONGO_URL="mongodb://localhost:27017"
   DB_NAME="neatpulse_db"
   JWT_SECRET_KEY="your-secret-key-here"
   ```

5. Run the server:
   ```bash
   uvicorn server:app --reload --host 0.0.0.0 --port 8001
   ```

Backend will run on: http://localhost:8001

### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   yarn install
   # or
   npm install
   ```

3. Update `.env` file with your backend URL:
   ```
   REACT_APP_BACKEND_URL=http://localhost:8001
   ```

4. Start the development server:
   ```bash
   yarn start
   # or
   npm start
   ```

Frontend will run on: http://localhost:3000

## Database Setup

Make sure MongoDB is installed and running:

```bash
# Install MongoDB (Ubuntu/Debian)
sudo apt-get install mongodb

# Start MongoDB
sudo systemctl start mongodb

# Check status
sudo systemctl status mongodb
```

## Environment Variables

### Backend (.env)
- `MONGO_URL` - MongoDB connection string
- `DB_NAME` - Database name
- `JWT_SECRET_KEY` - Secret key for JWT tokens
- `JWT_ALGORITHM` - JWT algorithm (HS256)
- `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` - Token expiry time
- `CORS_ORIGINS` - Allowed CORS origins

### Frontend (.env)
- `REACT_APP_BACKEND_URL` - Backend API URL

## API Documentation

See `backend/API_DOCUMENTATION.md` for complete API reference.

**Key endpoints:**
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `POST /api/forms` - Create form (Organizer)
- `GET /api/forms` - Get all forms (Seeker)
- `POST /api/submissions` - Submit form (Seeker)
- `GET /api/notifications` - Get notifications

## User Roles

### Organizer
- Create internship and event forms
- View submissions
- Manage forms (update, delete)
- Receive notifications

### Seeker
- Browse all active forms
- Submit applications
- Upload files (resumes, documents)
- View submission history

## Form Types

1. **Internship Forms** - Predefined fields for internship applications
2. **Event Forms** - Predefined fields for event registrations

## Tech Stack

**Backend:**
- FastAPI
- MongoDB (Motor async driver)
- PyJWT for authentication
- Bcrypt for password hashing
- Python 3.8+

**Frontend:**
- React 19
- React Router v7
- Tailwind CSS
- shadcn/ui components
- Axios for API calls
- date-fns for date formatting

## Testing

Test credentials available in backend tests:
- Organizer: organizer@test.com / password123
- Seeker: seeker@test.com / password123

## Production Deployment

### Backend
1. Set strong JWT_SECRET_KEY
2. Use production MongoDB instance
3. Configure CORS_ORIGINS properly
4. Use gunicorn or similar WSGI server

### Frontend
1. Update REACT_APP_BACKEND_URL to production URL
2. Build for production: `yarn build`
3. Deploy build folder to hosting service

## Support

For issues or questions, refer to:
- API Documentation in `/backend/API_DOCUMENTATION.md`
- Backend Summary in `/backend/BACKEND_SUMMARY.md`

## License

MIT License

---

**Built with ❤️ - MeetPulse: Connecting Organizers and Seekers**
