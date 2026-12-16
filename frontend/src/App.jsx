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
import Reminders from './pages/Reminders';
import Community from './pages/Community';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import QnA from './pages/QnA';

import ProtectedRoute from './components/ProtectedRoute'; 
import AppLayout from './components/AppLayout'; 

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
        
        {/* 🌟 APP ROUTES (Wrapped in AppLayout) */}
        <Route path="/home" element={<ProtectedRoute><AppLayout><Home /></AppLayout></ProtectedRoute>} />
        <Route path="/E-Garden" element={<ProtectedRoute><AppLayout><EGarden /></AppLayout></ProtectedRoute>} />
        <Route path="/E-Garden/:plantId" element={<ProtectedRoute><AppLayout><GardenPlantDetails /></AppLayout></ProtectedRoute>} />
        <Route path="/dr-plant" element={<ProtectedRoute><AppLayout><DrPlant /></AppLayout></ProtectedRoute>} />
        <Route path="/dr-plant-scan" element={<ProtectedRoute><AppLayout><PlantScan /></AppLayout></ProtectedRoute>} />  
        <Route path="/reminders" element={<ProtectedRoute><AppLayout><Reminders /></AppLayout></ProtectedRoute>} />

        {/* 🌟 NEW ROUTES */}
        <Route path="/community" element={<ProtectedRoute><AppLayout><Community /></AppLayout></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><AppLayout><Profile /></AppLayout></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><AppLayout><Settings /></AppLayout></ProtectedRoute>} />
        <Route path="/qna" element={<ProtectedRoute><AppLayout><QnA /></AppLayout></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;