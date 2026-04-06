import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formsAPI, dashboardAPI, submissionsAPI } from '../../api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { FileText, CheckCircle, Clock, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';

const SeekerDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [forms, setForms] = useState([]);
  const [filteredForms, setFilteredForms] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterForms();
  }, [searchQuery, filterType, forms]);

  const fetchData = async () => {
    try {
      const [statsData, formsData] = await Promise.all([
        dashboardAPI.getSeekerStats(),
        formsAPI.getAllForms()
      ]);
      setStats(statsData);
      setForms(formsData);
      setFilteredForms(formsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterForms = () => {
    let filtered = forms;

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(form => form.form_type === filterType);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(form => 
        form.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        form.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredForms(filtered);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="seeker-dashboard">
      <div>
        <h1 className="text-3xl font-bold">Seeker Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {user?.full_name}!</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Available Forms</p>
                <h3 className="text-2xl font-bold">{stats?.available_forms || 0}</h3>
              </div>
              <FileText className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Submitted Forms</p>
                <h3 className="text-2xl font-bold">{stats?.submitted_forms || 0}</h3>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Upcoming Deadlines</p>
                <h3 className="text-2xl font-bold">{stats?.upcoming_deadlines || 0}</h3>
              </div>
              <Clock className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Available Forms */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <CardTitle>Available Opportunities</CardTitle>
            <Link to="/seeker/submissions">
              <Button variant="outline" size="sm">View My Submissions</Button>
            </Link>
          </div>
          
          {/* Search and Filter */}
          <div className="flex flex-col md:flex-row gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search forms..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Button 
                variant={filterType === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('all')}
              >
                All
              </Button>
              <Button 
                variant={filterType === 'internship' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('internship')}
              >
                Internships
              </Button>
              <Button 
                variant={filterType === 'event' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('event')}
              >
                Events
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredForms.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">No forms available</p>
                <p className="text-sm">Check back later for new opportunities</p>
              </div>
            ) : (
              filteredForms.map((form) => (
                <div 
                  key={form.id} 
                  className="p-5 border rounded-lg hover:shadow-md transition-all"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold">{form.title}</h3>
                        <Badge variant="outline">{form.form_type}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{form.description}</p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>By: {form.organizer_name}</span>
                        {form.deadline && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Deadline: {format(new Date(form.deadline), 'MMM dd, yyyy')}
                          </span>
                        )}
                      </div>
                    </div>
                    <Link to={`/seeker/forms/${form.id}`}>
                      <Button data-testid="view-form-button">
                        View & Apply
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SeekerDashboard;