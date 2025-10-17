import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { Plus, Edit, Trash2, Users, Briefcase, FileText } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const AdminDashboard = () => {
  const { token } = useAuth();
  const [drives, setDrives] = useState([]);
  const [students, setStudents] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [showDriveDialog, setShowDriveDialog] = useState(false);
  const [editingDrive, setEditingDrive] = useState(null);
  const [driveForm, setDriveForm] = useState({
    company_name: '',
    role: '',
    package: '',
    eligibility: '',
    type: 'on-campus',
    deadline: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [drivesRes, studentsRes, analyticsRes] = await Promise.all([
        axios.get(`${API}/drives`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/students`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/analytics`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setDrives(drivesRes.data);
      setStudents(studentsRes.data);
      setAnalytics(analyticsRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    }
  };

  const handleSubmitDrive = async (e) => {
    e.preventDefault();
    try {
      if (editingDrive) {
        await axios.put(`${API}/drives/${editingDrive.id}`, driveForm, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Drive updated successfully');
      } else {
        await axios.post(`${API}/drives`, driveForm, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Drive created successfully');
      }
      setShowDriveDialog(false);
      setEditingDrive(null);
      setDriveForm({
        company_name: '',
        role: '',
        package: '',
        eligibility: '',
        type: 'on-campus',
        deadline: ''
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save drive');
    }
  };

  const handleDeleteDrive = async (driveId) => {
    if (!window.confirm('Are you sure you want to delete this drive?')) return;
    try {
      await axios.delete(`${API}/drives/${driveId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Drive deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete drive');
    }
  };

  const handleEditDrive = (drive) => {
    setEditingDrive(drive);
    setDriveForm({
      company_name: drive.company_name,
      role: drive.role,
      package: drive.package,
      eligibility: drive.eligibility,
      type: drive.type,
      deadline: drive.deadline
    });
    setShowDriveDialog(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900" data-testid="admin-dashboard-title">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Manage placement drives and students</p>
        </div>

        {/* Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card data-testid="admin-analytics-drives">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Drives</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="admin-total-drives-count">{analytics.total_drives || 0}</div>
            </CardContent>
          </Card>
          <Card data-testid="admin-analytics-students">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Students</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="admin-total-students-count">{analytics.total_students || 0}</div>
            </CardContent>
          </Card>
          <Card data-testid="admin-analytics-applications">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="admin-total-applications-count">{analytics.total_applications || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* Drives Management */}
        <Card className="mb-8" data-testid="admin-drives-management-card">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Placement Drives</CardTitle>
              <Dialog open={showDriveDialog} onOpenChange={setShowDriveDialog}>
                <DialogTrigger asChild>
                  <Button onClick={() => { setEditingDrive(null); setDriveForm({ company_name: '', role: '', package: '', eligibility: '', type: 'on-campus', deadline: '' }); }} data-testid="admin-add-drive-button">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Drive
                  </Button>
                </DialogTrigger>
                <DialogContent data-testid="admin-drive-dialog">
                  <DialogHeader>
                    <DialogTitle>{editingDrive ? 'Edit Drive' : 'Add New Drive'}</DialogTitle>
                    <DialogDescription>Fill in the placement drive details</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmitDrive}>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="company_name">Company Name</Label>
                        <Input
                          id="company_name"
                          value={driveForm.company_name}
                          onChange={(e) => setDriveForm({ ...driveForm, company_name: e.target.value })}
                          required
                          data-testid="admin-drive-company-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="role">Role</Label>
                        <Input
                          id="role"
                          value={driveForm.role}
                          onChange={(e) => setDriveForm({ ...driveForm, role: e.target.value })}
                          required
                          data-testid="admin-drive-role-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="package">Package</Label>
                        <Input
                          id="package"
                          value={driveForm.package}
                          onChange={(e) => setDriveForm({ ...driveForm, package: e.target.value })}
                          required
                          placeholder="e.g., 10-12 LPA"
                          data-testid="admin-drive-package-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="eligibility">Eligibility</Label>
                        <Input
                          id="eligibility"
                          value={driveForm.eligibility}
                          onChange={(e) => setDriveForm({ ...driveForm, eligibility: e.target.value })}
                          required
                          placeholder="e.g., 70% in 10th, 12th, B.Tech CGPA > 7"
                          data-testid="admin-drive-eligibility-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="type">Type</Label>
                        <select
                          id="type"
                          value={driveForm.type}
                          onChange={(e) => setDriveForm({ ...driveForm, type: e.target.value })}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          data-testid="admin-drive-type-select"
                        >
                          <option value="on-campus">On-Campus</option>
                          <option value="off-campus">Off-Campus</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="deadline">Deadline</Label>
                        <Input
                          id="deadline"
                          type="date"
                          value={driveForm.deadline}
                          onChange={(e) => setDriveForm({ ...driveForm, deadline: e.target.value })}
                          required
                          data-testid="admin-drive-deadline-input"
                        />
                      </div>
                    </div>
                    <DialogFooter className="mt-6">
                      <Button type="submit" data-testid="admin-drive-submit-button">
                        {editingDrive ? 'Update' : 'Create'}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {drives.length === 0 ? (
              <p className="text-gray-600 text-center py-4">No drives created yet.</p>
            ) : (
              <div className="space-y-4">
                {drives.map((drive, idx) => (
                  <div key={drive.id} className="flex justify-between items-center p-4 border rounded-lg" data-testid={`admin-drive-item-${idx}`}>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">{drive.company_name}</h3>
                        <Badge variant="outline" data-testid={`admin-drive-type-badge-${idx}`}>{drive.type}</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{drive.role} - {drive.package}</p>
                      <p className="text-sm text-gray-500 mt-1">Deadline: {new Date(drive.deadline).toLocaleDateString()}</p>
                      <p className="text-sm text-gray-500">Applications: {drive.applied_students?.length || 0}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEditDrive(drive)} data-testid={`admin-drive-edit-button-${idx}`}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => handleDeleteDrive(drive.id)} data-testid={`admin-drive-delete-button-${idx}`}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Students List */}
        <Card data-testid="admin-students-list-card">
          <CardHeader>
            <CardTitle>Registered Students</CardTitle>
          </CardHeader>
          <CardContent>
            {students.length === 0 ? (
              <p className="text-gray-600 text-center py-4">No students registered yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Name</th>
                      <th className="text-left p-2">Email</th>
                      <th className="text-left p-2">Department</th>
                      <th className="text-left p-2">CGPA</th>
                      <th className="text-left p-2">Resume</th>
                      <th className="text-left p-2">Applications</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student, idx) => (
                      <tr key={student.id} className="border-b" data-testid={`admin-student-row-${idx}`}>
                        <td className="p-2">{student.name}</td>
                        <td className="p-2">{student.email}</td>
                        <td className="p-2">{student.department || 'N/A'}</td>
                        <td className="p-2">{student.btech_cgpa || 'N/A'}</td>
                        <td className="p-2">
                          {student.resume_url ? (
                            <a
                              href={`${BACKEND_URL}${student.resume_url}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-teal-600 hover:underline"
                              data-testid={`admin-student-resume-link-${idx}`}
                            >
                              View
                            </a>
                          ) : (
                            'No Resume'
                          )}
                        </td>
                        <td className="p-2" data-testid={`admin-student-applications-count-${idx}`}>{student.applications?.length || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};