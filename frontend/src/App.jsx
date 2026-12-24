import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import SplashScreen from './pages/SplashScreen';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import UserLevel from './pages/UserLevel';
import Home from './pages/Home';
import EGarden from './pages/EGarden';
import GardenPlantDetails from './pages/GardenPlantDetails';
import DrPlant from './pages/DrPlant';
import PlantScan from './pages/PlantScan';
import QnA from './pages/QnA';
import Profile from './pages/Profile';
import Settings from './pages/Settings';

import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import CommunityFeed from './pages/CommunityFeed';
import CreatePost from './pages/CreatePost';
import { ToastProvider } from './components/Toast';

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes (No Nav Bar) */}
          <Route path="/" element={<SplashScreen />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />

          {/* Protected Setup (No Nav Bar) */}
          <Route path="/user-level" element={<ProtectedRoute><UserLevel /></ProtectedRoute>} />

          {/* APP ROUTES (Wrapped in AppLayout) */}
          <Route path="/home" element={<ProtectedRoute><AppLayout><Home /></AppLayout></ProtectedRoute>} />

          {/* E-Garden Routes */}
          <Route path="/E-Garden" element={<ProtectedRoute><AppLayout><EGarden /></AppLayout></ProtectedRoute>} />
          <Route path="/E-Garden/:plantId" element={<ProtectedRoute><AppLayout><GardenPlantDetails /></AppLayout></ProtectedRoute>} />

          {/* Dr. Plant Routes */}
          <Route path="/dr-plant" element={<ProtectedRoute><AppLayout><DrPlant /></AppLayout></ProtectedRoute>} />
          <Route path="/dr-plant-scan" element={<ProtectedRoute><AppLayout><PlantScan /></AppLayout></ProtectedRoute>} />

          {/* Community Forum Routes */}
          <Route
            path="/community"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <CommunityFeed />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/create-post"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <CreatePost />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route path="/qna" element={<ProtectedRoute><AppLayout><QnA /></AppLayout></ProtectedRoute>} />

          {/* Profile & Settings Routes */}
          <Route path="/profile" element={<ProtectedRoute><AppLayout><Profile /></AppLayout></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><AppLayout><Settings /></AppLayout></ProtectedRoute>} />

          {/* Catch-all: redirect unknown paths (like /index.html) back into the app */}
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;