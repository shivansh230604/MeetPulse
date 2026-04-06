import React, { useState, useEffect } from 'react';
import { submissionsAPI } from '../../api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { FileText, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';

const MySubmissionsPage = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const data = await submissionsAPI.getMySubmissions();
      setSubmissions(data);
    } catch (error) {
      console.error('Error fetching submissions:', error);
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
      <Link to="/seeker/dashboard">
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>My Submissions</CardTitle>
        </CardHeader>
        <CardContent>
          {submissions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">No submissions yet</p>
              <Link to="/seeker/dashboard">
                <Button className="mt-4">Browse Available Forms</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <div 
                  key={submission.id} 
                  className="p-5 border rounded-lg"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="text-lg font-semibold">{submission.form_title}</h3>
                      <p className="text-sm text-muted-foreground">
                        Submitted on {format(new Date(submission.submitted_at), 'MMM dd, yyyy HH:mm')}
                      </p>
                    </div>
                    <Badge variant="outline">{submission.status}</Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Your Responses:</h4>
                    {submission.responses.slice(0, 3).map((response, idx) => (
                      <div key={idx} className="text-sm">
                        <span className="font-medium">{response.field_name}: </span>
                        <span className="text-muted-foreground">
                          {response.value.length > 50 
                            ? response.value.substring(0, 50) + '...' 
                            : response.value}
                        </span>
                      </div>
                    ))}
                    {submission.files.length > 0 && (
                      <div className="text-sm">
                        <span className="font-medium">Attached Files: </span>
                        <span className="text-muted-foreground">{submission.files.length} file(s)</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MySubmissionsPage;