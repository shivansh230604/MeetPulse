import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formsAPI, dashboardAPI, notificationsAPI } from '../../api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, FileText, CheckCircle, XCircle, Users, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';

const OrganizerDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [forms, setForms] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsData, formsData, notifData, unreadData] = await Promise.all([
        dashboardAPI.getOrganizerStats(),
        formsAPI.getMyForms(),
        notificationsAPI.getNotifications(),
        notificationsAPI.getUnreadCount()
      ]);
      setStats(statsData);
      setForms(formsData);
      setNotifications(notifData.slice(0, 5)); // Latest 5
      setUnreadCount(unreadData.unread_count);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="organizer-dashboard">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Organizer Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {user?.full_name}!</p>
        </div>
        <Link to="/organizer/create-form">
          <Button data-testid="create-form-button">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Form
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Forms</p>
                <h3 className="text-2xl font-bold">{stats?.total_forms || 0}</h3>
              </div>
              <FileText className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Forms</p>
                <h3 className="text-2xl font-bold">{stats?.active_forms || 0}</h3>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Closed Forms</p>
                <h3 className="text-2xl font-bold">{stats?.closed_forms || 0}</h3>
              </div>
              <XCircle className="h-8 w-8 text-gray-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Submissions</p>
                <h3 className="text-2xl font-bold">{stats?.total_submissions || 0}</h3>
              </div>
              <Users className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* My Forms */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>My Forms</CardTitle>
                <Link to="/organizer/forms">
                  <Button variant="ghost" size="sm">View All</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {forms.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No forms created yet</p>
                    <Link to="/organizer/create-form">
                      <Button className="mt-4" size="sm">Create Your First Form</Button>
                    </Link>
                  </div>
                ) : (
                  forms.slice(0, 5).map((form) => (
                    <div key={form.id} className="flex justify-between items-center p-4 border rounded-lg hover:bg-accent transition-colors">
                      <div className="flex-1">
                        <Link to={`/organizer/forms/${form.id}`}>
                          <h4 className="font-semibold hover:underline">{form.title}</h4>
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {form.submission_count} submission{form.submission_count !== 1 ? 's' : ''}
                        </p>
                        {form.deadline && (
                          <p className="text-xs text-muted-foreground">
                            Deadline: {format(new Date(form.deadline), 'MMM dd, yyyy')}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={form.status === 'active' ? 'default' : 'secondary'}>
                          {form.status}
                        </Badge>
                        <Badge variant="outline">{form.form_type}</Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Notifications */}
        <div>
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notifications
                  {unreadCount > 0 && (
                    <Badge variant="destructive" className="ml-2">{unreadCount}</Badge>
                  )}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {notifications.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No notifications yet
                  </p>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      className={`p-3 rounded-lg border text-sm ${
                        !notif.read ? 'bg-blue-50 border-blue-200' : ''
                      }`}
                    >
                      <p className="text-sm">{notif.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(notif.created_at), 'MMM dd, HH:mm')}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default OrganizerDashboard;