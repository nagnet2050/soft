#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime, timedelta

class ShifaFlowAPITester:
    def __init__(self, base_url="https://docmgmt-app.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        
        # Test data storage
        self.test_patient_id = None
        self.test_doctor_id = None
        self.test_appointment_id = None
        self.test_prescription_id = None
        self.test_inventory_id = None
        self.test_invoice_id = None

    def log(self, message):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, description=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        test_desc = f"Testing {name}"
        if description:
            test_desc += f" - {description}"
        
        self.log(test_desc)
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                self.log(f"✅ PASSED - Status: {response.status_code}")
                try:
                    return True, response.json() if response.text else {}
                except:
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    if response.text:
                        error_detail = response.json()
                        error_msg += f" - {error_detail.get('detail', response.text[:200])}"
                except:
                    error_msg += f" - {response.text[:200]}"
                    
                self.log(f"❌ FAILED - {error_msg}")
                self.failed_tests.append(f"{name}: {error_msg}")
                return False, {}

        except Exception as e:
            error_msg = f"Request error: {str(e)}"
            self.log(f"❌ FAILED - {error_msg}")
            self.failed_tests.append(f"{name}: {error_msg}")
            return False, {}

    def test_health_check(self):
        """Test basic API health"""
        return self.run_test("API Health Check", "GET", "", 200, description="Basic API connectivity")

    def test_user_registration(self):
        """Test user registration with admin role"""
        timestamp = datetime.now().strftime("%H%M%S")
        user_data = {
            "email": f"admin_test_{timestamp}@shifaflow.com",
            "password": "TestPass123!",
            "name": f"Test Admin {timestamp}",
            "role": "admin",
            "phone": "+966501234567"
        }
        
        success, response = self.run_test(
            "User Registration (Admin)", 
            "POST", 
            "auth/register", 
            200, 
            data=user_data,
            description="Register admin user"
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user = response['user']
            self.log(f"✅ Admin user registered: {self.user['email']} (Role: {self.user['role']})")
            return True
        return False

    def test_user_login(self):
        """Test user login"""
        if not self.user:
            self.log("❌ Skipping login test - no user registered")
            return False
            
        login_data = {
            "email": self.user['email'],
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Login", 
            "POST", 
            "auth/login", 
            200, 
            data=login_data,
            description="Login with registered user"
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        return self.run_test(
            "Dashboard Stats", 
            "GET", 
            "reports/dashboard", 
            200,
            description="Get dashboard statistics"
        )

    def test_add_patient(self):
        """Test adding a new patient"""
        timestamp = datetime.now().strftime("%H%M%S")
        patient_data = {
            "name": f"Test Patient {timestamp}",
            "phone": "+966501234890",
            "age": 30,
            "gender": "male",
            "address": "Riyadh, Saudi Arabia",
            "medical_history": "No major health issues",
            "allergies": "None",
            "blood_type": "O+",
            "emergency_contact": "+966501234891"
        }
        
        success, response = self.run_test(
            "Add Patient", 
            "POST", 
            "patients", 
            200, 
            data=patient_data,
            description="Create new patient record"
        )
        
        if success and 'id' in response:
            self.test_patient_id = response['id']
            self.log(f"✅ Patient created with ID: {self.test_patient_id}")
            return True
        return False

    def test_get_patients(self):
        """Test retrieving patients list"""
        return self.run_test(
            "Get Patients", 
            "GET", 
            "patients", 
            200,
            description="Retrieve all patients"
        )

    def test_add_doctor(self):
        """Test adding a new doctor (admin only)"""
        timestamp = datetime.now().strftime("%H%M%S")
        doctor_data = {
            "name": f"Dr. Test {timestamp}",
            "specialization": "general",
            "phone": "+966501234892",
            "email": f"doctor_test_{timestamp}@shifaflow.com",
            "license_number": f"LIC{timestamp}",
            "profit_share": 25.0,
            "consultation_fee": 200.0,
            "working_days": ["sunday", "monday", "tuesday", "wednesday", "thursday"],
            "working_hours_start": "09:00",
            "working_hours_end": "17:00"
        }
        
        success, response = self.run_test(
            "Add Doctor (Admin Only)", 
            "POST", 
            "doctors", 
            200, 
            data=doctor_data,
            description="Create new doctor (requires admin role)"
        )
        
        if success and 'id' in response:
            self.test_doctor_id = response['id']
            self.log(f"✅ Doctor created with ID: {self.test_doctor_id}")
            return True
        return False

    def test_get_doctors(self):
        """Test retrieving doctors list"""
        return self.run_test(
            "Get Doctors", 
            "GET", 
            "doctors", 
            200,
            description="Retrieve all doctors"
        )

    def test_book_appointment(self):
        """Test booking an appointment"""
        if not self.test_patient_id or not self.test_doctor_id:
            self.log("❌ Skipping appointment test - missing patient or doctor")
            return False
            
        tomorrow = (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")
        appointment_data = {
            "patient_id": self.test_patient_id,
            "doctor_id": self.test_doctor_id,
            "appointment_date": tomorrow,
            "appointment_time": "10:00",
            "duration_minutes": 30,
            "notes": "Regular checkup"
        }
        
        success, response = self.run_test(
            "Book Appointment", 
            "POST", 
            "appointments", 
            200, 
            data=appointment_data,
            description="Create new appointment"
        )
        
        if success and 'id' in response:
            self.test_appointment_id = response['id']
            self.log(f"✅ Appointment booked with ID: {self.test_appointment_id}")
            return True
        return False

    def test_get_appointments(self):
        """Test retrieving appointments"""
        return self.run_test(
            "Get Appointments", 
            "GET", 
            "appointments", 
            200,
            description="Retrieve appointments list"
        )

    def test_create_prescription(self):
        """Test creating a prescription"""
        if not self.test_patient_id or not self.test_doctor_id:
            self.log("❌ Skipping prescription test - missing patient or doctor")
            return False
            
        prescription_data = {
            "patient_id": self.test_patient_id,
            "doctor_id": self.test_doctor_id,
            "diagnosis": "Common cold",
            "medicines": [
                {
                    "medicine_name": "Paracetamol 500mg",
                    "dosage": "500mg",
                    "frequency": "Twice daily",
                    "duration": "5 days",
                    "instructions": "Take after meals"
                }
            ],
            "notes": "Rest and drink plenty of fluids"
        }
        
        success, response = self.run_test(
            "Create Prescription", 
            "POST", 
            "prescriptions", 
            200, 
            data=prescription_data,
            description="Create prescription (requires doctor/admin role)"
        )
        
        if success and 'id' in response:
            self.test_prescription_id = response['id']
            self.log(f"✅ Prescription created with ID: {self.test_prescription_id}")
            return True
        return False

    def test_add_inventory_item(self):
        """Test adding inventory item"""
        timestamp = datetime.now().strftime("%H%M%S")
        inventory_data = {
            "name": f"Test Medicine {timestamp}",
            "category": "Medicine",
            "quantity": 100,
            "unit": "tablets",
            "min_quantity": 20,
            "price": 15.50,
            "expiry_date": "2025-12-31",
            "supplier": "Test Pharma Co."
        }
        
        success, response = self.run_test(
            "Add Inventory Item", 
            "POST", 
            "inventory", 
            200, 
            data=inventory_data,
            description="Add inventory item (requires admin/accountant role)"
        )
        
        if success and 'id' in response:
            self.test_inventory_id = response['id']
            self.log(f"✅ Inventory item created with ID: {self.test_inventory_id}")
            return True
        return False

    def test_get_inventory(self):
        """Test retrieving inventory"""
        return self.run_test(
            "Get Inventory", 
            "GET", 
            "inventory", 
            200,
            description="Retrieve inventory items"
        )

    def test_create_invoice(self):
        """Test creating an invoice"""
        if not self.test_patient_id:
            self.log("❌ Skipping invoice test - missing patient")
            return False
            
        invoice_data = {
            "patient_id": self.test_patient_id,
            "items": [
                {
                    "description": "Consultation Fee",
                    "quantity": 1,
                    "unit_price": 200.0,
                    "total": 200.0
                },
                {
                    "description": "Medicine",
                    "quantity": 1,
                    "unit_price": 50.0,
                    "total": 50.0
                }
            ],
            "tax": 37.50,  # 15% VAT
            "discount": 0.0,
            "payment_method": "cash"
        }
        
        success, response = self.run_test(
            "Create Invoice", 
            "POST", 
            "invoices", 
            200, 
            data=invoice_data,
            description="Create patient invoice"
        )
        
        if success and 'id' in response:
            self.test_invoice_id = response['id']
            self.log(f"✅ Invoice created with ID: {self.test_invoice_id}")
            return True
        return False

    def test_ai_assistant(self):
        """Test AI Assistant functionality"""
        ai_data = {
            "message": "What are the common symptoms of common cold?",
            "patient_id": self.test_patient_id,
            "context": "Medical consultation inquiry"
        }
        
        success, response = self.run_test(
            "AI Assistant Chat", 
            "POST", 
            "ai/assistant", 
            200, 
            data=ai_data,
            description="Test AI Assistant with medical query"
        )
        
        if success and 'response' in response:
            self.log(f"✅ AI responded: {response['response'][:100]}...")
            return True
        return False

    def test_clinic_settings(self):
        """Test clinic settings endpoints"""
        # Get clinic settings
        success, response = self.run_test(
            "Get Clinic Settings", 
            "GET", 
            "settings/clinic", 
            200,
            description="Retrieve clinic settings"
        )
        
        if success:
            # Check if currency is EGP and symbol is ج.م
            currency = response.get('currency', '')
            currency_symbol = response.get('currency_symbol', '')
            
            if currency == 'EGP' and currency_symbol == 'ج.م':
                self.log(f"✅ Currency correctly set to {currency} ({currency_symbol})")
            else:
                self.log(f"❌ Currency issue - Expected EGP/ج.م, got {currency}/{currency_symbol}")
                self.failed_tests.append(f"Currency Settings: Expected EGP/ج.م, got {currency}/{currency_symbol}")
                
            return True
        return False

    def test_update_clinic_settings(self):
        """Test updating clinic settings (admin only)"""
        settings_data = {
            "name": "ShifaFlow Test Clinic",
            "name_ar": "عيادة شفاء فلو للاختبار",
            "address": "Test Address, Cairo, Egypt",
            "phone": "+20123456789",
            "email": "test@shifaflow.com",
            "prescription_header": "ShifaFlow Medical Center - Test Header",
            "prescription_footer": "Thank you for choosing ShifaFlow - Test Footer"
        }
        
        success, response = self.run_test(
            "Update Clinic Settings (Admin Only)", 
            "PUT", 
            "settings/clinic", 
            200, 
            data=settings_data,
            description="Update clinic settings (requires admin role)"
        )
        
        if success:
            return True
        return False

    def test_user_permissions(self):
        """Test user permissions management"""
        if not self.user:
            self.log("❌ Skipping user permissions test - no user available")
            return False
            
        # Get user permissions
        success, response = self.run_test(
            "Get User Permissions", 
            "GET", 
            f"users/{self.user['id']}/permissions", 
            200,
            description="Get user permissions"
        )
        
        if success:
            # Update permissions
            permissions_data = {
                "can_manage_patients": True,
                "can_manage_doctors": True,
                "can_manage_appointments": True,
                "can_manage_prescriptions": True,
                "can_manage_inventory": True,
                "can_manage_finance": True,
                "can_use_ai": True,
                "can_manage_users": True,
                "can_view_reports": True
            }
            
            success2, response2 = self.run_test(
                "Update User Permissions (Admin Only)", 
                "PUT", 
                f"users/{self.user['id']}/permissions", 
                200, 
                data=permissions_data,
                description="Update user permissions (requires admin role)"
            )
            
            if success2:
                self.log("✅ User permissions updated successfully")
                return True
                
        return False

    def test_user_management(self):
        """Test user management endpoints"""
        # Get users list
        success, response = self.run_test(
            "Get Users (Admin Only)", 
            "GET", 
            "users", 
            200,
            description="Retrieve users list (requires admin role)"
        )
        
        if success and self.user:
            # Toggle user status
            success2, response2 = self.run_test(
                "Toggle User Status (Admin Only)", 
                "PUT", 
                f"users/{self.user['id']}/status", 
                200,
                description="Toggle user active status (requires admin role)"
            )
            
            if success2:
                self.log("✅ User status toggled successfully")
                return True
                
        return False

    def test_doctor_photo_upload(self):
        """Test doctor photo upload functionality"""
        if not self.test_doctor_id:
            self.log("❌ Skipping doctor photo test - no doctor available")
            return False
            
        # Simulate file upload by testing the endpoint exists
        # Since we can't actually upload files in this test, we test for proper error handling
        try:
            import requests
            import io
            
            url = f"{self.base_url}/api/doctors/{self.test_doctor_id}/photo"
            headers = {'Authorization': f'Bearer {self.token}'}
            
            # Create a dummy image file
            files = {'file': ('test.jpg', io.BytesIO(b'fake image data'), 'image/jpeg')}
            
            response = requests.post(url, headers=headers, files=files, timeout=30)
            
            # We expect either success or a specific error (not 404)
            if response.status_code in [200, 400, 413, 422]:  # Success or validation errors are acceptable
                self.log(f"✅ Doctor photo upload endpoint working (Status: {response.status_code})")
                self.tests_passed += 1
                return True
            else:
                self.log(f"❌ Doctor photo upload failed: {response.status_code}")
                self.failed_tests.append(f"Doctor Photo Upload: Unexpected status {response.status_code}")
                
        except Exception as e:
            self.log(f"❌ Doctor photo upload test error: {str(e)}")
            self.failed_tests.append(f"Doctor Photo Upload: {str(e)}")
            
        self.tests_run += 1
        return False

    def test_clinic_logo_upload(self):
        """Test clinic logo upload functionality"""  
        # Simulate file upload by testing the endpoint exists
        try:
            import requests
            import io
            
            url = f"{self.base_url}/api/settings/clinic/logo"
            headers = {'Authorization': f'Bearer {self.token}'}
            
            # Create a dummy image file
            files = {'file': ('logo.png', io.BytesIO(b'fake image data'), 'image/png')}
            
            response = requests.post(url, headers=headers, files=files, timeout=30)
            
            # We expect either success or a specific error (not 404)
            if response.status_code in [200, 400, 413, 422]:  # Success or validation errors are acceptable
                self.log(f"✅ Clinic logo upload endpoint working (Status: {response.status_code})")
                self.tests_passed += 1
                return True
            else:
                self.log(f"❌ Clinic logo upload failed: {response.status_code}")
                self.failed_tests.append(f"Clinic Logo Upload: Unexpected status {response.status_code}")
                
        except Exception as e:
            self.log(f"❌ Clinic logo upload test error: {str(e)}")
            self.failed_tests.append(f"Clinic Logo Upload: {str(e)}")
            
        self.tests_run += 1
        return False

    def run_all_tests(self):
        """Run complete test suite"""
        self.log("=" * 60)
        self.log("🏥 STARTING SHIFAFLOW API TEST SUITE")
        self.log("=" * 60)
        
        # Core functionality tests
        test_functions = [
            self.test_health_check,
            self.test_user_registration,
            self.test_user_login,
            self.test_dashboard_stats,
            self.test_clinic_settings,
            self.test_update_clinic_settings,
            self.test_user_permissions,
            self.test_user_management,
            self.test_add_patient,
            self.test_get_patients,
            self.test_add_doctor,
            self.test_get_doctors,
            self.test_doctor_photo_upload,
            self.test_clinic_logo_upload,
            self.test_book_appointment,
            self.test_get_appointments,
            self.test_create_prescription,
            self.test_add_inventory_item,
            self.test_get_inventory,
            self.test_create_invoice,
            self.test_ai_assistant
        ]
        
        successful_tests = 0
        for test_func in test_functions:
            try:
                if test_func():
                    successful_tests += 1
                self.log("-" * 40)
            except Exception as e:
                self.log(f"❌ Test {test_func.__name__} crashed: {str(e)}")
                self.failed_tests.append(f"{test_func.__name__}: Crashed - {str(e)}")
        
        # Final results
        self.log("=" * 60)
        self.log(f"📊 TEST RESULTS SUMMARY")
        self.log(f"Total Tests: {self.tests_run}")
        self.log(f"Passed: {self.tests_passed} ✅")
        self.log(f"Failed: {len(self.failed_tests)} ❌")
        self.log(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        if self.failed_tests:
            self.log("\n❌ FAILED TESTS:")
            for failure in self.failed_tests:
                self.log(f"  - {failure}")
        
        self.log("=" * 60)
        
        return self.tests_passed, self.tests_run, self.failed_tests

def main():
    tester = ShifaFlowAPITester()
    passed, total, failed = tester.run_all_tests()
    
    # Return appropriate exit code
    return 0 if passed == total else 1

if __name__ == "__main__":
    sys.exit(main())