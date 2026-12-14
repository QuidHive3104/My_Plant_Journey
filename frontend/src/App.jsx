import { BrowserRouter, Routes, Route } from 'react-router-dom';
import SplashScreen from './pages/SplashScreen';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import UserLevel from './pages/UserLevel';
import Home from './pages/Home';           
import EGarden from './pages/EGarden';
import GardenPlantDetails from './pages/GardenPlantDetails';
import DrPlant from './pages/DrPlant';
import PlantScan from './pages/PlantScan';
import ProtectedRoute from './components/ProtectedRoute'; 
import AppLayout from './components/AppLayout'; // 🌟 IMPORT THE LAYOUT
import Profile from './pages/Profile';
import Settings from './pages/Settings';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes (No Nav Bar) */}
        <Route path="/" element={<SplashScreen />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />

        {/* Protected Setup (No Nav Bar) */}
        <Route path="/user-level" element={<ProtectedRoute><UserLevel /></ProtectedRoute>} />
        
        {/* 🌟 APP ROUTES (Wrapped in AppLayout for Bottom Nav & Menu) */}
        <Route path="/home" element={
          <ProtectedRoute>
            <AppLayout><Home /></AppLayout>
          </ProtectedRoute>
        } />
      
        <Route path="/E-Garden" element={
          <ProtectedRoute>
            <AppLayout><EGarden /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/E-Garden/:plantId" element={
          <ProtectedRoute>
            <AppLayout><GardenPlantDetails /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/dr-plant" element={
          <ProtectedRoute>
            <AppLayout><DrPlant /></AppLayout>
          </ProtectedRoute>
        } />  

        {/* NEW: AI scan page (species + care + disease) */}
        <Route path="/dr-plant-scan" element={
          <ProtectedRoute>
            <AppLayout><PlantScan /></AppLayout>
          </ProtectedRoute>
        } />  

        {/* NEW: Profile page */}
        <Route path="/profile" element={
          <ProtectedRoute>
            <AppLayout><Profile /></AppLayout>
          </ProtectedRoute>
        } />  

        {/* NEW: Settings page */}
        <Route 
        path="/settings" 
        element={<ProtectedRoute><Settings /></ProtectedRoute>} 
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;