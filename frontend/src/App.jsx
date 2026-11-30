import { BrowserRouter, Routes, Route } from 'react-router-dom';
import SplashScreen from './pages/SplashScreen';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import UserLevel from './pages/UserLevel';
import EGarden from './pages/EGarden'; 
import GardenPlantDetails from './pages/GardenPlantDetails';
import DrPlant from './pages/DrPlant';
import ProtectedRoute from './components/ProtectedRoute'; 
import AddPlant from './pages/AddPlant';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<SplashScreen />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        
        {/* Protected Routes */}
        <Route 
          path="/user-level" 
          element={
            <ProtectedRoute>
              <UserLevel />
            </ProtectedRoute>
          } 
        />
        
        
          {/* Protected E-Garden Routes */}
          <Route
            path="/e-garden"
            element={
              <ProtectedRoute>
                <EGarden />
              </ProtectedRoute>
            }
          />

          <Route
            path="/e-garden/:plantId"
            element={
              <ProtectedRoute>
                <GardenPlantDetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="/add-plant"
            element={
              <ProtectedRoute>
                <AddPlant />
              </ProtectedRoute>
            }
          />


        {/* Dr. Plant Route */}
        <Route path="/dr-plant" element={<DrPlant />} />  
      </Routes>
    </BrowserRouter>
  );
}

export default App;