import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { formsAPI } from '../../api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Users } from 'lucide-react';
import { format } from 'date-fns';

const FormSubmissionsPage = () => {
  const { formId } = useParams();
  const [form, setForm] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [formId]);

  const fetchData = async () => {
    try {
      const [formData, submissionsData] = await Promise.all([
        formsAPI.getForm(formId),
        formsAPI.getFormSubmissions(formId)
      ]);
      setForm(formData);
      setSubmissions(submissionsData);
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
    <div className="container mx-auto p-6">
      <Link to="/organizer/forms">
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to My Forms
        </Button>
      </Link>

      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl mb-2">{form?.title}</CardTitle>
              <p className="text-muted-foreground">{form?.description}</p>
            </div>
            <div className="flex gap-2">
              <Badge variant={form?.status === 'active' ? 'default' : 'secondary'}>
                {form?.status}
              </Badge>
              <Badge variant="outline">{form?.form_type}</Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            <CardTitle>Submissions ({submissions.length})</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {submissions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">No submissions yet</p>
              <p className="text-sm">Submissions will appear here once seekers apply</p>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <div key={submission.id} className="p-5 border rounded-lg">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-semibold text-lg">{submission.seeker_name}</h3>
                      <p className="text-sm text-muted-foreground">{submission.seeker_email}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Submitted: {format(new Date(submission.submitted_at), 'MMM dd, yyyy HH:mm')}
                      </p>
                    </div>
                    <Badge>{submission.status}</Badge>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {submission.responses.map((response, idx) => (
                      <div key={idx} className="space-y-1">
                        <p className="text-sm font-medium capitalize">
                          {response.field_name.replace('_', ' ')}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {response.value || 'N/A'}
                        </p>
                      </div>
                    ))}
                  </div>

                  {submission.files.length > 0 && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-sm font-medium mb-2">Attached Files:</p>
                      <div className="flex gap-2">
                        {submission.files.map((file, idx) => (
                          <Badge key={idx} variant="outline">{file}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default FormSubmissionsPage;