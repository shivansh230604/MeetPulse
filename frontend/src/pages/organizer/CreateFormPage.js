import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formsAPI } from '../../api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const CreateFormPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    form_type: 'internship',
    deadline: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const submitData = { ...formData };
      if (submitData.deadline) {
        submitData.deadline = new Date(submitData.deadline).toISOString();
      } else {
        delete submitData.deadline;
      }

      await formsAPI.createForm(submitData);
      navigate('/organizer/forms');
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to create form');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-3xl">
      <Link to="/organizer/dashboard">
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Create New Form</CardTitle>
          <CardDescription>
            Create an internship or event form for seekers to apply
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label>Form Type</Label>
              <RadioGroup 
                value={formData.form_type} 
                onValueChange={(value) => setFormData({...formData, form_type: value})}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="internship" id="internship" />
                  <Label htmlFor="internship" className="font-normal cursor-pointer">
                    Internship - For hiring interns
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="event" id="event" />
                  <Label htmlFor="event" className="font-normal cursor-pointer">
                    Event - For event registrations
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                name="title"
                placeholder="E.g., Software Engineering Internship"
                value={formData.title}
                onChange={handleChange}
                required
                data-testid="form-title-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Describe the opportunity..."
                value={formData.description}
                onChange={handleChange}
                rows={4}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="deadline">Deadline (Optional)</Label>
              <Input
                id="deadline"
                name="deadline"
                type="datetime-local"
                value={formData.deadline}
                onChange={handleChange}
              />
              <p className="text-sm text-muted-foreground">
                Leave empty for no deadline
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold mb-2">Form Fields (Auto-generated)</h4>
              <p className="text-sm text-muted-foreground mb-2">
                Based on your selection, the following fields will be included:
              </p>
              {formData.form_type === 'internship' ? (
                <ul className="text-sm space-y-1 list-disc list-inside">
                  <li>Full Name, Email, Phone</li>
                  <li>College/University, Year of Study</li>
                  <li>Resume Upload (required)</li>
                  <li>Skills, Why interested</li>
                  <li>Previous Experience</li>
                </ul>
              ) : (
                <ul className="text-sm space-y-1 list-disc list-inside">
                  <li>Full Name, Email, Phone</li>
                  <li>College/University, Year of Study</li>
                  <li>Why want to participate</li>
                  <li>Previous event experience</li>
                  <li>Certificate needed</li>
                </ul>
              )}
            </div>

            <div className="flex gap-4">
              <Button 
                type="submit" 
                className="flex-1"
                disabled={loading}
                data-testid="create-form-submit-button"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Form'
                )}
              </Button>
              <Button 
                type="button" 
                variant="outline"
                onClick={() => navigate('/organizer/dashboard')}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default CreateFormPage;