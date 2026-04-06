import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formsAPI } from '../../api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, ArrowLeft, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

const MyFormsPage = () => {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchForms();
  }, []);

  const fetchForms = async () => {
    try {
      const data = await formsAPI.getMyForms();
      setForms(data);
    } catch (error) {
      console.error('Error fetching forms:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (formId) => {
    if (window.confirm('Are you sure you want to delete this form? All submissions will be lost.')) {
      try {
        await formsAPI.deleteForm(formId);
        setForms(forms.filter(f => f.id !== formId));
      } catch (error) {
        console.error('Error deleting form:', error);
        alert('Failed to delete form');
      }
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
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <Link to="/organizer/dashboard">
            <Button variant="ghost" className="mb-2">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">My Forms</h1>
        </div>
        <Link to="/organizer/create-form">
          <Button>Create New Form</Button>
        </Link>
      </div>

      {forms.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg mb-2">No forms created yet</p>
            <Link to="/organizer/create-form">
              <Button>Create Your First Form</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {forms.map((form) => (
            <Card key={form.id}>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-xl font-semibold">{form.title}</h3>
                      <Badge variant={form.status === 'active' ? 'default' : 'secondary'}>
                        {form.status}
                      </Badge>
                      <Badge variant="outline">{form.form_type}</Badge>
                    </div>
                    <p className="text-muted-foreground mb-3">{form.description}</p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="font-medium">
                        {form.submission_count} submission{form.submission_count !== 1 ? 's' : ''}
                      </span>
                      {form.deadline && (
                        <span>Deadline: {format(new Date(form.deadline), 'MMM dd, yyyy')}</span>
                      )}
                      <span>Created: {format(new Date(form.created_at), 'MMM dd, yyyy')}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/organizer/forms/${form.id}/submissions`}>
                      <Button variant="outline">View Submissions</Button>
                    </Link>
                    <Button 
                      variant="destructive" 
                      size="icon"
                      onClick={() => handleDelete(form.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyFormsPage;