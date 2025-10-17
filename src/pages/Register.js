import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import { GraduationCap } from 'lucide-react';

export const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    tenth_marks: '',
    twelfth_marks: '',
    btech_cgpa: '',
    department: '',
    year: '',
    section: ''
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const submitData = { ...formData };
      // Only parse numeric fields if they're not empty strings
      if (submitData.tenth_marks && submitData.tenth_marks !== '') {
        submitData.tenth_marks = parseFloat(submitData.tenth_marks);
      } else {
        delete submitData.tenth_marks;
      }
      if (submitData.twelfth_marks && submitData.twelfth_marks !== '') {
        submitData.twelfth_marks = parseFloat(submitData.twelfth_marks);
      } else {
        delete submitData.twelfth_marks;
      }
      if (submitData.btech_cgpa && submitData.btech_cgpa !== '') {
        submitData.btech_cgpa = parseFloat(submitData.btech_cgpa);
      } else {
        delete submitData.btech_cgpa;
      }
      
      // Remove empty optional fields
      Object.keys(submitData).forEach(key => {
        if (submitData[key] === '' || submitData[key] === null) {
          delete submitData[key];
        }
      });
      
      await register(submitData);
      toast.success('Registration successful!');
      navigate(formData.role === 'admin' ? '/admin' : '/dashboard');
    } catch (error) {
      const errorMsg = error.response?.data?.detail || error.message || 'Registration failed';
      toast.error(typeof errorMsg === 'string' ? errorMsg : 'Registration failed');
      console.error('Registration error:', error.response?.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl" data-testid="register-form-card">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center mb-4">
            <GraduationCap className="w-6 h-6 text-teal-600" />
          </div>
          <CardTitle className="text-2xl">Create Account</CardTitle>
          <CardDescription>Join the Campus Placement Portal</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  data-testid="register-name-input"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  data-testid="register-email-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  data-testid="register-password-input"
                />
              </div>
              <div>
                <Label htmlFor="role">Role</Label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  data-testid="register-role-select"
                >
                  <option value="student">Student</option>
                  <option value="admin">Admin/TPO</option>
                </select>
              </div>
            </div>

            {formData.role === 'student' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="tenth_marks">10th Marks (%)</Label>
                    <Input
                      id="tenth_marks"
                      name="tenth_marks"
                      type="number"
                      step="0.01"
                      value={formData.tenth_marks}
                      onChange={handleChange}
                      data-testid="register-tenth-marks-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="twelfth_marks">12th Marks (%)</Label>
                    <Input
                      id="twelfth_marks"
                      name="twelfth_marks"
                      type="number"
                      step="0.01"
                      value={formData.twelfth_marks}
                      onChange={handleChange}
                      data-testid="register-twelfth-marks-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="btech_cgpa">B.Tech CGPA</Label>
                    <Input
                      id="btech_cgpa"
                      name="btech_cgpa"
                      type="number"
                      step="0.01"
                      max="10"
                      value={formData.btech_cgpa}
                      onChange={handleChange}
                      data-testid="register-cgpa-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="department">Department</Label>
                    <Input
                      id="department"
                      name="department"
                      value={formData.department}
                      onChange={handleChange}
                      placeholder="e.g., CSE"
                      data-testid="register-department-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="year">Year</Label>
                    <select
                      id="year"
                      name="year"
                      value={formData.year}
                      onChange={handleChange}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      data-testid="register-year-select"
                    >
                      <option value="">Select Year</option>
                      <option value="1">1st Year</option>
                      <option value="2">2nd Year</option>
                      <option value="3">3rd Year</option>
                      <option value="4">4th Year</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="section">Section</Label>
                    <Input
                      id="section"
                      name="section"
                      value={formData.section}
                      onChange={handleChange}
                      placeholder="e.g., A"
                      data-testid="register-section-input"
                    />
                  </div>
                </div>
              </>
            )}

            <Button type="submit" className="w-full" disabled={loading} data-testid="register-submit-button">
              {loading ? 'Creating Account...' : 'Register'}
            </Button>
          </form>

          <div className="mt-4 text-center text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-teal-600 hover:underline" data-testid="register-login-link">
              Login here
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};