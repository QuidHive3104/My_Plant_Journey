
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
import Community from './pages/Community';
import QnA from './pages/QnA';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import AddPlant from './pages/AddPlant';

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
        <Route
          path="/user-level"
          element={
            <ProtectedRoute>
              <UserLevel />
            </ProtectedRoute>
          }
        />

        {/* Home Route */}
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Home />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        {/* E-Garden Routes */}
        <Route
          path="/E-Garden"
          element={
            <ProtectedRoute>
              <AppLayout>
                <EGarden />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/E-Garden/:plantId"
          element={
            <ProtectedRoute>
              <AppLayout>
                <GardenPlantDetails />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        {/* Manual Add Plant Route */}
        <Route
          path="/add-plant"
          element={
            <ProtectedRoute>
              <AppLayout>
                <AddPlant />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        {/* Dr. Plant Routes */}
        <Route
          path="/dr-plant"
          element={
            <ProtectedRoute>
              <AppLayout>
                <DrPlant />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/dr-plant-scan"
          element={
            <ProtectedRoute>
              <AppLayout>
                <PlantScan />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        {/* Community and QnA Routes */}
        <Route
          path="/community"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Community />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/qna"
          element={
            <ProtectedRoute>
              <AppLayout>
                <QnA />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        {/* Profile and Settings Routes */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Profile />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Settings />
              </AppLayout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
