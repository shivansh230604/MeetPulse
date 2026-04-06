# NeatPulse Backend API Documentation

## Base URL
```
http://localhost:8001/api
```

## Authentication
All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## 🔐 Authentication Endpoints

### 1. Register User
**POST** `/api/auth/register`

Register a new user (organizer or seeker).

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "full_name": "John Doe",
  "role": "organizer",  // or "seeker"
  "phone": "1234567890"  // optional
}
```

**Response:**
```json
{
  "access_token": "eyJhbGci...",
  "token_type": "bearer",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "full_name": "John Doe",
    "role": "organizer",
    "phone": "1234567890",
    "created_at": "2026-03-22T06:18:46.644968Z",
    "updated_at": "2026-03-22T06:18:46.644971Z"
  }
}
```

### 2. Login
**POST** `/api/auth/login`

Login an existing user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:** Same as register

### 3. Get Current User
**GET** `/api/auth/me`

Get details of the currently logged-in user.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "full_name": "John Doe",
  "role": "organizer",
  "phone": "1234567890",
  "created_at": "2026-03-22T06:18:46Z",
  "updated_at": "2026-03-22T06:18:46Z"
}
```

---

## 📝 Form Endpoints

### 4. Create Form (Organizer Only)
**POST** `/api/forms`

Create a new form.

**Headers:** `Authorization: Bearer <organizer_token>`

**Request Body:**
```json
{
  "title": "Software Engineering Internship",
  "description": "Join our team as a software engineering intern",
  "form_type": "internship",  // or "event"
  "deadline": "2026-06-30T23:59:59Z"  // optional
}
```

**Response:**
```json
{
  "id": "form-uuid",
  "title": "Software Engineering Internship",
  "description": "Join our team...",
  "form_type": "internship",
  "deadline": "2026-06-30T23:59:59Z",
  "organizer_id": "organizer-uuid",
  "organizer_name": "Test Organizer",
  "organizer_email": "organizer@test.com",
  "status": "active",
  "fields": [
    {
      "name": "full_name",
      "label": "Full Name",
      "field_type": "text",
      "required": true,
      "options": null
    },
    // ... more fields
  ],
  "created_at": "2026-03-22T06:18:46Z",
  "updated_at": "2026-03-22T06:18:46Z",
  "submission_count": 0
}
```

**Predefined Fields:**

**Internship Form:**
- Full Name (text, required)
- Email (email, required)
- Phone (phone, required)
- College/University (text, required)
- Year of Study (dropdown, required)
- Resume (file, required)
- Skills (textarea, required)
- Why interested (textarea, required)
- Previous Experience (textarea, optional)

**Event Form:**
- Full Name (text, required)
- Email (email, required)
- Phone (phone, required)
- College/University (text, required)
- Year of Study (dropdown, required)
- Why participate (textarea, required)
- Previous event experience (textarea, optional)
- Need certificate (checkbox, optional)

### 5. Get All Forms (Seeker View)
**GET** `/api/forms`

Get all active public forms.

**Headers:** `Authorization: Bearer <token>`

**Response:** Array of form objects

### 6. Get My Forms (Organizer Only)
**GET** `/api/forms/my-forms`

Get all forms created by the organizer.

**Headers:** `Authorization: Bearer <organizer_token>`

**Response:** Array of form objects with `submission_count`

### 7. Get Single Form
**GET** `/api/forms/{form_id}`

Get details of a specific form.

**Headers:** `Authorization: Bearer <token>`

**Response:** Form object

### 8. Update Form (Organizer Only)
**PUT** `/api/forms/{form_id}`

Update a form.

**Headers:** `Authorization: Bearer <organizer_token>`

**Request Body:**
```json
{
  "title": "Updated Title",  // optional
  "description": "Updated Description",  // optional
  "deadline": "2026-07-30T23:59:59Z",  // optional
  "status": "closed"  // optional: "active" or "closed"
}
```

**Response:** Updated form object

### 9. Delete Form (Organizer Only)
**DELETE** `/api/forms/{form_id}`

Delete a form and all its submissions.

**Headers:** `Authorization: Bearer <organizer_token>`

**Response:**
```json
{
  "message": "Form deleted successfully"
}
```

---

## 📤 Submission Endpoints

### 10. Upload File
**POST** `/api/submissions/upload`

Upload a file (resume, certificate, etc.).

**Headers:** `Authorization: Bearer <token>`

**Request:** `multipart/form-data`
- `file`: File to upload

**Response:**
```json
{
  "filename": "unique-uuid.pdf",
  "original_filename": "resume.pdf"
}
```

### 11. Submit Form (Seeker Only)
**POST** `/api/submissions`

Submit a form with responses.

**Headers:** `Authorization: Bearer <seeker_token>`

**Request Body:**
```json
{
  "form_id": "form-uuid",
  "responses": [
    {
      "field_name": "full_name",
      "value": "John Doe"
    },
    {
      "field_name": "email",
      "value": "john@example.com"
    },
    {
      "field_name": "resume",
      "value": "unique-uuid.pdf"  // filename from upload endpoint
    },
    // ... more responses
  ]
}
```

**Response:**
```json
{
  "id": "submission-uuid",
  "form_id": "form-uuid",
  "seeker_id": "seeker-uuid",
  "seeker_name": "John Doe",
  "seeker_email": "john@example.com",
  "responses": [...],
  "files": ["unique-uuid.pdf"],
  "submitted_at": "2026-03-22T06:19:03Z",
  "status": "submitted",
  "form_title": "Software Engineering Internship"
}
```

**Validation:**
- Form must exist and be active
- Deadline must not have passed
- User cannot submit the same form twice

### 12. Get My Submissions (Seeker Only)
**GET** `/api/submissions/my-submissions`

Get all submissions by the seeker.

**Headers:** `Authorization: Bearer <seeker_token>`

**Response:** Array of submission objects

### 13. Get Form Submissions (Organizer Only)
**GET** `/api/forms/{form_id}/submissions`

Get all submissions for a specific form.

**Headers:** `Authorization: Bearer <organizer_token>`

**Response:** Array of submission objects

---

## 🔔 Notification Endpoints

### 14. Get Notifications
**GET** `/api/notifications`

Get all notifications for the current user.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
[
  {
    "id": "notification-uuid",
    "user_id": "organizer-uuid",
    "form_id": "form-uuid",
    "submission_id": "submission-uuid",
    "message": "New submission received for 'Software Engineering Internship' from John Doe",
    "read": false,
    "created_at": "2026-03-22T06:19:03Z"
  }
]
```

### 15. Mark Notification as Read
**PUT** `/api/notifications/{notification_id}/read`

Mark a notification as read.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "message": "Notification marked as read"
}
```

### 16. Get Unread Count
**GET** `/api/notifications/unread-count`

Get count of unread notifications.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "unread_count": 5
}
```

---

## 📊 Dashboard Endpoints

### 17. Get Organizer Stats
**GET** `/api/dashboard/organizer-stats`

Get dashboard statistics for organizers.

**Headers:** `Authorization: Bearer <organizer_token>`

**Response:**
```json
{
  "total_forms": 10,
  "active_forms": 8,
  "closed_forms": 2,
  "total_submissions": 45
}
```

### 18. Get Seeker Stats
**GET** `/api/dashboard/seeker-stats`

Get dashboard statistics for seekers.

**Headers:** `Authorization: Bearer <seeker_token>`

**Response:**
```json
{
  "available_forms": 25,
  "submitted_forms": 5,
  "upcoming_deadlines": 3
}
```

---

## Error Responses

All endpoints may return the following error responses:

**400 Bad Request:**
```json
{
  "detail": "Error message"
}
```

**401 Unauthorized:**
```json
{
  "detail": "Invalid authentication credentials"
}
```

**403 Forbidden:**
```json
{
  "detail": "Only organizers can create forms"
}
```

**404 Not Found:**
```json
{
  "detail": "Form not found"
}
```

---

## User Roles

### Organizer
- Can create, update, and delete forms
- Can view submissions for their forms
- Receives notifications when forms are submitted
- Has access to organizer dashboard stats

### Seeker
- Can view all active public forms
- Can submit forms with file uploads
- Can view their submission history
- Has access to seeker dashboard stats
- Cannot submit the same form twice

---

## File Uploads

- Uploaded files are stored in `/app/backend/uploads/`
- Files are renamed with unique UUIDs to prevent conflicts
- Original filename is preserved in the response
- File field responses should contain the unique filename from the upload endpoint

---

## JWT Configuration

- Token expiry: 7 days (10080 minutes)
- Algorithm: HS256
- Secret key: Configured in `.env` file

---

## Environment Variables

Required in `/app/backend/.env`:
```
MONGO_URL="mongodb://localhost:27017"
DB_NAME="neatpulse_db"
CORS_ORIGINS="*"
JWT_SECRET_KEY="your-secret-key-here"
JWT_ALGORITHM="HS256"
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=10080
```

---

## Testing the API

You can test the API using:
- cURL (see examples in `/tmp/test_neatpulse.sh`)
- Postman
- Thunder Client (VS Code extension)
- Any HTTP client

Example cURL request:
```bash
# Register
curl -X POST http://localhost:8001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "full_name": "Test User",
    "role": "seeker"
  }'

# Login
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'

# Get forms (with token)
curl -X GET http://localhost:8001/api/forms \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## Database Collections

### users
- Stores both organizers and seekers
- Password is hashed using bcrypt

### forms
- Stores forms created by organizers
- Includes predefined fields based on form_type

### submissions
- Stores form submissions by seekers
- Includes responses and uploaded file references

### notifications
- Stores notifications for organizers
- Created automatically when forms are submitted

---

## Next Steps for Frontend

To build the frontend, you'll need to:

1. **Authentication Pages:**
   - Register page (with role selection)
   - Login page

2. **Organizer Module:**
   - Dashboard (showing stats)
   - Create form page
   - My forms list
   - View submissions for each form
   - Notifications panel

3. **Seeker Module:**
   - Dashboard (showing available forms)
   - Browse forms page
   - Form detail and submission page
   - My submissions history

4. **Common Components:**
   - Protected routes based on user role
   - File upload component
   - Form builder for displaying dynamic fields
   - Date/time display with deadline indicators

---

**Backend Status:** ✅ Fully Functional

All API endpoints are tested and working correctly!
