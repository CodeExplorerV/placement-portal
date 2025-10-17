import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import axios from 'axios';
import { Upload, FileText, Briefcase, CheckCircle, Clock, XCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const StudentDashboard = () => {
  const { user, token, fetchUser } = useAuth();
  const [drives, setDrives] = useState([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchDrives();
  }, []);

  const fetchDrives = async () => {
    try {
      const response = await axios.get(`${API}/drives`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDrives(response.data);
    } catch (error) {
      toast.error('Failed to fetch drives');
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.pdf')) {
      toast.error('Only PDF files are allowed');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      await axios.post(`${API}/upload/resume`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success('Resume uploaded successfully!');
      fetchUser();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Resume upload failed');
    } finally {
      setUploading(false);
    }
  };

  const getApplicationStatus = (driveId) => {
    const application = user?.applications?.find(app => app.drive_id === driveId);
    return application?.status || null;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900" data-testid="student-dashboard-title">Student Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome back, {user?.name}!</p>
        </div>

        {/* Profile Card */}
        <Card className="mb-8" data-testid="student-profile-card">
          <CardHeader>
            <CardTitle>Your Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-600">10th Marks</p>
                <p className="text-lg font-semibold" data-testid="student-tenth-marks">{user?.tenth_marks || 'N/A'}%</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">12th Marks</p>
                <p className="text-lg font-semibold" data-testid="student-twelfth-marks">{user?.twelfth_marks || 'N/A'}%</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">B.Tech CGPA</p>
                <p className="text-lg font-semibold" data-testid="student-cgpa">{user?.btech_cgpa || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Department</p>
                <p className="text-lg font-semibold" data-testid="student-department">{user?.department || 'N/A'}</p>
              </div>
            </div>

            <div className="mt-6">
              <Label htmlFor="resume-upload" className="block mb-2">Resume</Label>
              {user?.resume_url ? (
                <div className="flex items-center gap-4">
                  <a
                    href={`${BACKEND_URL}${user.resume_url}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-teal-600 hover:underline"
                    data-testid="student-resume-link"
                  >
                    <FileText className="w-4 h-4" />
                    View Resume
                  </a>
                  <Input
                    id="resume-upload"
                    type="file"
                    accept=".pdf"
                    onChange={handleResumeUpload}
                    disabled={uploading}
                    className="max-w-xs"
                    data-testid="student-resume-reupload-input"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <Input
                    id="resume-upload"
                    type="file"
                    accept=".pdf"
                    onChange={handleResumeUpload}
                    disabled={uploading}
                    className="max-w-xs"
                    data-testid="student-resume-upload-input"
                  />
                  {uploading && <span className="text-sm text-gray-600">Uploading...</span>}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Applied Drives */}
        {user?.applications && user.applications.length > 0 && (
          <Card className="mb-8" data-testid="student-applied-drives-card">
            <CardHeader>
              <CardTitle>Your Applications</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {user.applications.map((application, idx) => {
                  const drive = drives.find(d => d.id === application.drive_id);
                  if (!drive) return null;
                  return (
                    <div key={idx} className="flex justify-between items-center p-4 border rounded-lg" data-testid={`student-application-item-${idx}`}>
                      <div>
                        <h3 className="font-semibold">{drive.company_name}</h3>
                        <p className="text-sm text-gray-600">{drive.role}</p>
                      </div>
                      <Badge
                        variant={application.status === 'selected' ? 'default' : application.status === 'rejected' ? 'destructive' : 'secondary'}
                        data-testid={`student-application-status-${idx}`}
                      >
                        {application.status === 'selected' && <CheckCircle className="w-3 h-3 mr-1" />}
                        {application.status === 'rejected' && <XCircle className="w-3 h-3 mr-1" />}
                        {application.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                        {application.status}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Available Drives */}
        <Card data-testid="student-available-drives-card">
          <CardHeader>
            <CardTitle>Available Placement Drives</CardTitle>
          </CardHeader>
          <CardContent>
            {drives.length === 0 ? (
              <p className="text-gray-600 text-center py-4">No drives available at the moment.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {drives.map((drive, idx) => (
                  <Card key={drive.id} className="hover:shadow-lg transition-shadow" data-testid={`student-drive-card-${idx}`}>
                    <CardHeader>
                      <CardTitle className="text-lg">{drive.company_name}</CardTitle>
                      <Badge variant="outline" data-testid={`student-drive-type-${idx}`}>{drive.type}</Badge>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm">
                        <p><span className="font-semibold">Role:</span> {drive.role}</p>
                        <p><span className="font-semibold">Package:</span> {drive.package}</p>
                        <p><span className="font-semibold">Eligibility:</span> {drive.eligibility}</p>
                        <p><span className="font-semibold">Deadline:</span> {new Date(drive.deadline).toLocaleDateString()}</p>
                      </div>
                      {getApplicationStatus(drive.id) ? (
                        <Badge className="mt-4 w-full justify-center" data-testid={`student-drive-applied-badge-${idx}`}>
                          Applied
                        </Badge>
                      ) : (
                        <Button
                          className="mt-4 w-full"
                          onClick={() => window.location.href = '/drives'}
                          data-testid={`student-drive-view-details-${idx}`}
                        >
                          View Details
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};