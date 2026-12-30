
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
import AddPlant from './pages/AddPlant';

import CommunityFeed from './pages/CommunityFeed';
import CreatePost from './pages/CreatePost';

import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import { ToastProvider } from './components/Toast';

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<SplashScreen />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />

          {/* Protected Setup */}
          <Route
            path="/user-level"
            element={
              <ProtectedRoute>
                <UserLevel />
              </ProtectedRoute>
            }
          />

          {/* Home */}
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

          {/* E-Garden */}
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

          {/* Manual Add Plant */}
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

          {/* Dr. Plant AI */}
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

          {/* Community Forum */}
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

          {/* Q&A */}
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

          {/* Profile and Settings */}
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

          {/* Unknown routes */}
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
