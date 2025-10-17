import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { Briefcase, Calendar, DollarSign, CheckCircle, AlertCircle, MapPin, Sparkles } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const Drives = () => {
  const { user, token } = useAuth();
  const [drives, setDrives] = useState([]);
  const [selectedDrive, setSelectedDrive] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingEligibility, setCheckingEligibility] = useState(false);
  const [eligibilityResult, setEligibilityResult] = useState('');
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [roadmap, setRoadmap] = useState('');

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

  const handleApply = async (driveId) => {
    setLoading(true);
    try {
      await axios.post(
        `${API}/drives/apply`,
        { drive_id: driveId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Applied successfully!');
      window.location.reload();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to apply');
    } finally {
      setLoading(false);
    }
  };

  const checkEligibility = async (driveId) => {
    setCheckingEligibility(true);
    setEligibilityResult('');
    try {
      const response = await axios.post(
        `${API}/ai/eligibility`,
        { drive_id: driveId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEligibilityResult(response.data.eligibility_result);
    } catch (error) {
      toast.error('Failed to check eligibility');
    } finally {
      setCheckingEligibility(false);
    }
  };

  const generateRoadmap = async (companyName) => {
    setGeneratingRoadmap(true);
    setRoadmap('');
    try {
      const response = await axios.post(
        `${API}/ai/roadmap`,
        { company_name: companyName },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setRoadmap(response.data.roadmap);
    } catch (error) {
      toast.error('Failed to generate roadmap');
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  const hasApplied = (driveId) => {
    return user?.applications?.some(app => app.drive_id === driveId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50 to-indigo-100">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900" data-testid="drives-page-title">Placement Drives</h1>
          <p className="text-gray-600 mt-2">Explore and apply to available opportunities</p>
        </div>

        {drives.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-600">No placement drives available at the moment.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {drives.map((drive, idx) => (
              <Card key={drive.id} className="hover:shadow-xl transition-all duration-300 bg-white" data-testid={`drive-card-${idx}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-xl">{drive.company_name}</CardTitle>
                    <Badge variant={drive.type === 'on-campus' ? 'default' : 'secondary'} data-testid={`drive-type-badge-${idx}`}>
                      <MapPin className="w-3 h-3 mr-1" />
                      {drive.type}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-gray-500" />
                      <span className="text-sm"><strong>Role:</strong> {drive.role}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-gray-500" />
                      <span className="text-sm"><strong>Package:</strong> {drive.package}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-gray-500 mt-0.5" />
                      <span className="text-sm"><strong>Eligibility:</strong> {drive.eligibility}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      <span className="text-sm"><strong>Deadline:</strong> {new Date(drive.deadline).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="mt-6 space-y-2">
                    {user?.role === 'student' && (
                      <>
                        {hasApplied(drive.id) ? (
                          <Badge className="w-full justify-center py-2" data-testid={`drive-applied-badge-${idx}`}>
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Already Applied
                          </Badge>
                        ) : (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button className="w-full" onClick={() => setSelectedDrive(drive)} data-testid={`drive-view-details-button-${idx}`}>
                                View Details & Apply
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid={`drive-details-dialog-${idx}`}>
                              <DialogHeader>
                                <DialogTitle className="text-2xl">{drive.company_name}</DialogTitle>
                                <DialogDescription>{drive.role}</DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <h4 className="font-semibold mb-2">Package</h4>
                                  <p>{drive.package}</p>
                                </div>
                                <div>
                                  <h4 className="font-semibold mb-2">Eligibility Criteria</h4>
                                  <p>{drive.eligibility}</p>
                                </div>
                                <div>
                                  <h4 className="font-semibold mb-2">Type</h4>
                                  <Badge>{drive.type}</Badge>
                                </div>
                                <div>
                                  <h4 className="font-semibold mb-2">Application Deadline</h4>
                                  <p>{new Date(drive.deadline).toLocaleDateString()}</p>
                                </div>

                                {/* AI Features */}
                                <div className="border-t pt-4">
                                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                                    <Sparkles className="w-4 h-4 text-teal-600" />
                                    AI-Powered Features
                                  </h4>
                                  <div className="space-y-2">
                                    <Button
                                      variant="outline"
                                      className="w-full"
                                      onClick={() => checkEligibility(drive.id)}
                                      disabled={checkingEligibility}
                                      data-testid={`drive-check-eligibility-button-${idx}`}
                                    >
                                      {checkingEligibility ? 'Checking...' : 'Check My Eligibility'}
                                    </Button>
                                    {eligibilityResult && (
                                      <div className="p-3 bg-gray-50 rounded-md text-sm" data-testid={`drive-eligibility-result-${idx}`}>
                                        {eligibilityResult}
                                      </div>
                                    )}

                                    <Button
                                      variant="outline"
                                      className="w-full"
                                      onClick={() => generateRoadmap(drive.company_name)}
                                      disabled={generatingRoadmap}
                                      data-testid={`drive-generate-roadmap-button-${idx}`}
                                    >
                                      {generatingRoadmap ? 'Generating...' : 'Generate Preparation Roadmap'}
                                    </Button>
                                    {roadmap && (
                                      <div className="p-3 bg-gray-50 rounded-md text-sm whitespace-pre-wrap max-h-60 overflow-y-auto" data-testid={`drive-roadmap-result-${idx}`}>
                                        {roadmap}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <DialogFooter>
                                <Button
                                  onClick={() => handleApply(drive.id)}
                                  disabled={loading}
                                  data-testid={`drive-apply-button-${idx}`}
                                >
                                  {loading ? 'Applying...' : 'Apply Now'}
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        )}
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};