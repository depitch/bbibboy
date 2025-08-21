import requests
import sys
import json
from datetime import datetime

class AutoVenteAPITester:
    def __init__(self, base_url="https://vente-voitures-1.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.created_car_ids = []

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if endpoint else self.base_url
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if method == 'GET' and isinstance(response_data, list):
                        print(f"   Returned {len(response_data)} items")
                    elif method == 'POST' and 'id' in response_data:
                        print(f"   Created item with ID: {response_data['id']}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_get_all_cars(self):
        """Test getting all cars"""
        return self.run_test("Get All Cars", "GET", "cars", 200)

    def test_create_car(self):
        """Test creating a new car"""
        test_car = {
            "brand": "BMW",
            "model": "X5 Test",
            "year": 2023,
            "price": 75000.0,
            "mileage": 5000,
            "fuel_type": "Essence",
            "transmission": "Automatique",
            "color": "Bleu",
            "description": "BMW X5 de test pour les API",
            "image_url": "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=500"
        }
        
        success, response = self.run_test("Create Car", "POST", "cars", 200, data=test_car)
        if success and 'id' in response:
            self.created_car_ids.append(response['id'])
            return True, response
        return False, {}

    def test_get_car_by_id(self, car_id):
        """Test getting a specific car by ID"""
        return self.run_test(f"Get Car by ID ({car_id[:8]}...)", "GET", f"cars/{car_id}", 200)

    def test_update_car(self, car_id):
        """Test updating a car"""
        update_data = {
            "price": 72000.0,
            "mileage": 6000,
            "description": "BMW X5 de test - Prix mis à jour"
        }
        return self.run_test(f"Update Car ({car_id[:8]}...)", "PUT", f"cars/{car_id}", 200, data=update_data)

    def test_delete_car(self, car_id):
        """Test deleting a car"""
        return self.run_test(f"Delete Car ({car_id[:8]}...)", "DELETE", f"cars/{car_id}", 200)

    def test_get_stats(self):
        """Test getting car statistics"""
        return self.run_test("Get Car Statistics", "GET", "cars/stats/overview", 200)

    def test_car_filters(self):
        """Test car filtering functionality"""
        print(f"\n🔍 Testing Car Filters...")
        
        # Test brand filter
        success1, _ = self.run_test("Filter by Brand", "GET", "cars", 200, params={"brand": "Mercedes"})
        
        # Test price range filter
        success2, _ = self.run_test("Filter by Price Range", "GET", "cars", 200, 
                                  params={"min_price": 50000, "max_price": 100000})
        
        # Test year filter
        success3, _ = self.run_test("Filter by Year", "GET", "cars", 200, 
                                  params={"min_year": 2020, "max_year": 2023})
        
        # Test fuel type filter
        success4, _ = self.run_test("Filter by Fuel Type", "GET", "cars", 200, 
                                  params={"fuel_type": "Essence"})
        
        # Test mileage filter
        success5, _ = self.run_test("Filter by Max Mileage", "GET", "cars", 200, 
                                  params={"max_mileage": 20000})
        
        # Test combined filters
        success6, _ = self.run_test("Combined Filters", "GET", "cars", 200, 
                                  params={"brand": "Mercedes", "fuel_type": "Diesel", "max_price": 60000})
        
        return all([success1, success2, success3, success4, success5, success6])

    def test_error_cases(self):
        """Test error handling"""
        print(f"\n🔍 Testing Error Cases...")
        
        # Test getting non-existent car
        success1, _ = self.run_test("Get Non-existent Car", "GET", "cars/non-existent-id", 404)
        
        # Test updating non-existent car
        success2, _ = self.run_test("Update Non-existent Car", "PUT", "cars/non-existent-id", 404, 
                                  data={"price": 50000})
        
        # Test deleting non-existent car
        success3, _ = self.run_test("Delete Non-existent Car", "DELETE", "cars/non-existent-id", 404)
        
        # Test creating car with invalid data
        invalid_car = {
            "brand": "",  # Empty brand
            "model": "Test",
            "year": "invalid",  # Invalid year
            "price": -1000,  # Negative price
        }
        success4, _ = self.run_test("Create Car with Invalid Data", "POST", "cars", 422, data=invalid_car)
        
        return all([success1, success2, success3, success4])

def main():
    print("🚗 AutoVente Pro - Backend API Testing")
    print("=" * 50)
    
    tester = AutoVenteAPITester()
    
    # Test basic endpoints
    print("\n📋 BASIC ENDPOINT TESTS")
    print("-" * 30)
    
    tester.test_root_endpoint()
    tester.test_get_all_cars()
    tester.test_get_stats()
    
    # Test CRUD operations
    print("\n📋 CRUD OPERATION TESTS")
    print("-" * 30)
    
    # Create a test car
    success, car_data = tester.test_create_car()
    if success and car_data.get('id'):
        car_id = car_data['id']
        
        # Test getting the created car
        tester.test_get_car_by_id(car_id)
        
        # Test updating the car
        tester.test_update_car(car_id)
        
        # Test getting the updated car
        tester.test_get_car_by_id(car_id)
        
        # Test deleting the car
        tester.test_delete_car(car_id)
        
        # Verify car is deleted
        tester.run_test("Verify Car Deleted", "GET", f"cars/{car_id}", 404)
    else:
        print("❌ Could not create test car, skipping dependent tests")
    
    # Test filtering
    print("\n📋 FILTERING TESTS")
    print("-" * 30)
    tester.test_car_filters()
    
    # Test error cases
    print("\n📋 ERROR HANDLING TESTS")
    print("-" * 30)
    tester.test_error_cases()
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 FINAL RESULTS")
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed. Check the details above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())