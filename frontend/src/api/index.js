import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Forms API
export const formsAPI = {
  // Get all active forms (seeker view)
  getAllForms: async () => {
    const response = await axios.get(`${API}/forms`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get organizer's forms
  getMyForms: async () => {
    const response = await axios.get(`${API}/forms/my-forms`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get single form
  getForm: async (formId) => {
    const response = await axios.get(`${API}/forms/${formId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Create form
  createForm: async (formData) => {
    const response = await axios.post(`${API}/forms`, formData, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Update form
  updateForm: async (formId, formData) => {
    const response = await axios.put(`${API}/forms/${formId}`, formData, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Delete form
  deleteForm: async (formId) => {
    const response = await axios.delete(`${API}/forms/${formId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get form submissions
  getFormSubmissions: async (formId) => {
    const response = await axios.get(`${API}/forms/${formId}/submissions`, {
      headers: getAuthHeader()
    });
    return response.data;
  }
};

// Submissions API
export const submissionsAPI = {
  // Upload file
  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axios.post(`${API}/submissions/upload`, formData, {
      headers: {
        ...getAuthHeader(),
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  // Submit form
  submitForm: async (submissionData) => {
    const response = await axios.post(`${API}/submissions`, submissionData, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get my submissions
  getMySubmissions: async () => {
    const response = await axios.get(`${API}/submissions/my-submissions`, {
      headers: getAuthHeader()
    });
    return response.data;
  }
};

// Notifications API
export const notificationsAPI = {
  // Get notifications
  getNotifications: async () => {
    const response = await axios.get(`${API}/notifications`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Mark as read
  markAsRead: async (notificationId) => {
    const response = await axios.put(
      `${API}/notifications/${notificationId}/read`,
      {},
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  // Get unread count
  getUnreadCount: async () => {
    const response = await axios.get(`${API}/notifications/unread-count`, {
      headers: getAuthHeader()
    });
    return response.data;
  }
};

// Dashboard API
export const dashboardAPI = {
  // Get organizer stats
  getOrganizerStats: async () => {
    const response = await axios.get(`${API}/dashboard/organizer-stats`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get seeker stats
  getSeekerStats: async () => {
    const response = await axios.get(`${API}/dashboard/seeker-stats`, {
      headers: getAuthHeader()
    });
    return response.data;
  }
};
