import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { formsAPI, submissionsAPI } from '../../api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, ArrowLeft, Upload, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';

const FormSubmissionPage = () => {
  const { formId } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchForm();
  }, [formId]);

  const fetchForm = async () => {
    try {
      const data = await formsAPI.getForm(formId);
      setForm(data);
      // Initialize responses
      const initialResponses = {};
      data.fields.forEach(field => {
        initialResponses[field.name] = '';
      });
      setResponses(initialResponses);
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to load form');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (fieldName, value) => {
    setResponses({ ...responses, [fieldName]: value });
  };

  const handleFileUpload = async (fieldName, file) => {
    try {
      const result = await submissionsAPI.uploadFile(file);
      setUploadedFiles({ ...uploadedFiles, [fieldName]: result });
      setResponses({ ...responses, [fieldName]: result.filename });
    } catch (error) {
      setError('Failed to upload file');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const submissionData = {
        form_id: formId,
        responses: Object.keys(responses).map(fieldName => ({
          field_name: fieldName,
          value: responses[fieldName] || ''
        }))
      };

      await submissionsAPI.submitForm(submissionData);
      setSuccess(true);
      setTimeout(() => {
        navigate('/seeker/submissions');
      }, 2000);
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to submit form');
    } finally {
      setSubmitting(false);
    }
  };

  const renderField = (field) => {
    switch (field.field_type) {
      case 'text':
      case 'email':
      case 'phone':
        return (
          <Input
            type={field.field_type}
            value={responses[field.name] || ''}
            onChange={(e) => handleInputChange(field.name, e.target.value)}
            required={field.required}
            placeholder={`Enter ${field.label.toLowerCase()}`}
          />
        );

      case 'textarea':
        return (
          <Textarea
            value={responses[field.name] || ''}
            onChange={(e) => handleInputChange(field.name, e.target.value)}
            required={field.required}
            rows={4}
            placeholder={`Enter ${field.label.toLowerCase()}`}
          />
        );

      case 'dropdown':
        return (
          <Select
            value={responses[field.name] || ''}
            onValueChange={(value) => handleInputChange(field.name, value)}
            required={field.required}
          >
            <SelectTrigger>
              <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'file':
        return (
          <div className="space-y-2">
            <Input
              type="file"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) handleFileUpload(field.name, file);
              }}
              required={field.required}
              accept=".pdf,.doc,.docx,.txt"
            />
            {uploadedFiles[field.name] && (
              <div className="flex items-center gap-2 text-sm text-green-600">
                <CheckCircle className="h-4 w-4" />
                Uploaded: {uploadedFiles[field.name].original_filename}
              </div>
            )}
          </div>
        );

      case 'checkbox':
        return (
          <div className="flex items-center space-x-2">
            <Checkbox
              checked={responses[field.name] === 'true'}
              onCheckedChange={(checked) => handleInputChange(field.name, checked ? 'true' : 'false')}
            />
            <label className="text-sm font-normal">
              {field.label}
            </label>
          </div>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (success) {
    return (
      <div className="container mx-auto p-6 max-w-2xl">
        <Card>
          <CardContent className="p-12 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Form Submitted Successfully!</h2>
            <p className="text-muted-foreground mb-6">
              Your application has been sent to the organizer.
            </p>
            <Button onClick={() => navigate('/seeker/dashboard')}>
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-3xl">
      <Link to="/seeker/dashboard">
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>{form?.title}</CardTitle>
          <CardDescription>{form?.description}</CardDescription>
          <div className="flex gap-4 text-sm text-muted-foreground mt-2">
            <span>By: {form?.organizer_name}</span>
            {form?.deadline && (
              <span>Deadline: {format(new Date(form.deadline), 'MMM dd, yyyy')}</span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {form?.fields.map((field) => (
              <div key={field.name} className="space-y-2">
                <Label>
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </Label>
                {renderField(field)}
              </div>
            ))}

            <div className="flex gap-4 pt-4">
              <Button 
                type="submit" 
                className="flex-1"
                disabled={submitting}
                data-testid="submit-form-button"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  'Submit Application'
                )}
              </Button>
              <Button 
                type="button" 
                variant="outline"
                onClick={() => navigate('/seeker/dashboard')}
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

export default FormSubmissionPage;
