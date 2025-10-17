import requests
import sys
import json
import time
from datetime import datetime

class CampusPlacementAPITester:
    def __init__(self, base_url="https://placementportal-5.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.student_token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test data
        self.test_student = {
            "name": f"Test Student {datetime.now().strftime('%H%M%S')}",
            "email": f"student_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!",
            "role": "student",
            "tenth_marks": 85.5,
            "twelfth_marks": 88.0,
            "btech_cgpa": 8.2,
            "department": "CSE",
            "year": "4",
            "section": "A"
        }
        
        self.test_admin = {
            "name": f"Test Admin {datetime.now().strftime('%H%M%S')}",
            "email": f"admin_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "AdminPass123!",
            "role": "admin"
        }
        
        self.test_drive = {
            "company_name": "Test Company",
            "role": "Software Engineer",
            "package": "10-12 LPA",
            "eligibility": "70% in 10th, 12th, B.Tech CGPA > 7",
            "type": "on-campus",
            "deadline": "2025-12-31"
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        default_headers = {'Content-Type': 'application/json'}
        if headers:
            default_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for file uploads
                    file_headers = {k: v for k, v in default_headers.items() if k != 'Content-Type'}
                    response = requests.post(url, files=files, headers=file_headers)
                else:
                    response = requests.post(url, json=data, headers=default_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers)

            success = response.status_code == expected_status
            result = {
                'test_name': name,
                'method': method,
                'endpoint': endpoint,
                'expected_status': expected_status,
                'actual_status': response.status_code,
                'success': success,
                'response_data': None
            }
            
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    result['response_data'] = response.json()
                except:
                    result['response_data'] = response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                    result['error'] = error_data
                except:
                    result['error'] = response.text

            self.test_results.append(result)
            return success, result.get('response_data', {})

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            result = {
                'test_name': name,
                'method': method,
                'endpoint': endpoint,
                'expected_status': expected_status,
                'actual_status': 'ERROR',
                'success': False,
                'error': str(e)
            }
            self.test_results.append(result)
            return False, {}

    def test_student_registration(self):
        """Test student registration"""
        success, response = self.run_test(
            "Student Registration",
            "POST",
            "auth/register",
            200,
            data=self.test_student
        )
        if success and 'token' in response:
            self.student_token = response['token']
            print(f"   Student token obtained: {self.student_token[:20]}...")
            return True
        return False

    def test_admin_registration(self):
        """Test admin registration"""
        success, response = self.run_test(
            "Admin Registration",
            "POST",
            "auth/register",
            200,
            data=self.test_admin
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"   Admin token obtained: {self.admin_token[:20]}...")
            return True
        return False

    def test_student_login(self):
        """Test student login"""
        success, response = self.run_test(
            "Student Login",
            "POST",
            "auth/login",
            200,
            data={"email": self.test_student["email"], "password": self.test_student["password"]}
        )
        return success

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": self.test_admin["email"], "password": self.test_admin["password"]}
        )
        return success

    def test_get_current_user(self):
        """Test get current user endpoint"""
        if not self.student_token:
            print("❌ Skipping - No student token available")
            return False
            
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200,
            headers={'Authorization': f'Bearer {self.student_token}'}
        )
        return success

    def test_create_drive(self):
        """Test creating a placement drive (admin only)"""
        if not self.admin_token:
            print("❌ Skipping - No admin token available")
            return False
            
        success, response = self.run_test(
            "Create Drive",
            "POST",
            "drives",
            200,
            data=self.test_drive,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        if success and 'id' in response:
            self.drive_id = response['id']
            print(f"   Drive created with ID: {self.drive_id}")
            return True
        return False

    def test_get_drives(self):
        """Test getting all drives"""
        if not self.student_token:
            print("❌ Skipping - No student token available")
            return False
            
        success, response = self.run_test(
            "Get All Drives",
            "GET",
            "drives",
            200,
            headers={'Authorization': f'Bearer {self.student_token}'}
        )
        return success

    def test_apply_to_drive(self):
        """Test applying to a drive"""
        if not self.student_token or not hasattr(self, 'drive_id'):
            print("❌ Skipping - No student token or drive ID available")
            return False
            
        success, response = self.run_test(
            "Apply to Drive",
            "POST",
            "drives/apply",
            200,
            data={"drive_id": self.drive_id},
            headers={'Authorization': f'Bearer {self.student_token}'}
        )
        return success

    def test_get_students(self):
        """Test getting all students (admin only)"""
        if not self.admin_token:
            print("❌ Skipping - No admin token available")
            return False
            
        success, response = self.run_test(
            "Get All Students",
            "GET",
            "students",
            200,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        return success

    def test_analytics(self):
        """Test analytics endpoint (admin only)"""
        if not self.admin_token:
            print("❌ Skipping - No admin token available")
            return False
            
        success, response = self.run_test(
            "Get Analytics",
            "GET",
            "analytics",
            200,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        return success

    def test_ai_chat(self):
        """Test AI chat functionality"""
        if not self.student_token:
            print("❌ Skipping - No student token available")
            return False
            
        success, response = self.run_test(
            "AI Chat",
            "POST",
            "ai/chat",
            200,
            data={"message": "What are some tips for technical interviews?"},
            headers={'Authorization': f'Bearer {self.student_token}'}
        )
        if success:
            print(f"   AI Response: {response.get('response', '')[:100]}...")
        return success

    def test_ai_eligibility(self):
        """Test AI eligibility check"""
        if not self.student_token or not hasattr(self, 'drive_id'):
            print("❌ Skipping - No student token or drive ID available")
            return False
            
        success, response = self.run_test(
            "AI Eligibility Check",
            "POST",
            "ai/eligibility",
            200,
            data={"drive_id": self.drive_id},
            headers={'Authorization': f'Bearer {self.student_token}'}
        )
        if success:
            print(f"   Eligibility Result: {response.get('eligibility_result', '')[:100]}...")
        return success

    def test_ai_roadmap(self):
        """Test AI roadmap generation"""
        if not self.student_token:
            print("❌ Skipping - No student token available")
            return False
            
        success, response = self.run_test(
            "AI Roadmap Generation",
            "POST",
            "ai/roadmap",
            200,
            data={"company_name": "Google"},
            headers={'Authorization': f'Bearer {self.student_token}'}
        )
        if success:
            print(f"   Roadmap: {response.get('roadmap', '')[:100]}...")
        return success

    def test_update_drive(self):
        """Test updating a drive (admin only)"""
        if not self.admin_token or not hasattr(self, 'drive_id'):
            print("❌ Skipping - No admin token or drive ID available")
            return False
            
        update_data = {"package": "12-15 LPA"}
        success, response = self.run_test(
            "Update Drive",
            "PUT",
            f"drives/{self.drive_id}",
            200,
            data=update_data,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        return success

    def test_delete_drive(self):
        """Test deleting a drive (admin only)"""
        if not self.admin_token or not hasattr(self, 'drive_id'):
            print("❌ Skipping - No admin token or drive ID available")
            return False
            
        success, response = self.run_test(
            "Delete Drive",
            "DELETE",
            f"drives/{self.drive_id}",
            200,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        return success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Campus Placement Portal API Tests")
        print("=" * 50)
        
        # Authentication Tests
        print("\n📝 AUTHENTICATION TESTS")
        self.test_student_registration()
        self.test_admin_registration()
        self.test_student_login()
        self.test_admin_login()
        self.test_get_current_user()
        
        # Drive Management Tests
        print("\n🏢 DRIVE MANAGEMENT TESTS")
        self.test_create_drive()
        self.test_get_drives()
        self.test_update_drive()
        
        # Application Tests
        print("\n📋 APPLICATION TESTS")
        self.test_apply_to_drive()
        
        # Admin Tests
        print("\n👨‍💼 ADMIN TESTS")
        self.test_get_students()
        self.test_analytics()
        
        # AI Features Tests (with delays for AI processing)
        print("\n🤖 AI FEATURES TESTS")
        print("   (Adding delays for AI processing...)")
        self.test_ai_chat()
        time.sleep(2)  # Wait for AI processing
        self.test_ai_eligibility()
        time.sleep(2)  # Wait for AI processing
        self.test_ai_roadmap()
        time.sleep(2)  # Wait for AI processing
        
        # Cleanup Tests
        print("\n🗑️ CLEANUP TESTS")
        self.test_delete_drive()
        
        # Print Results
        print("\n" + "=" * 50)
        print(f"📊 FINAL RESULTS: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("❌ Some tests failed. Check the details above.")
            return 1

def main():
    tester = CampusPlacementAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())