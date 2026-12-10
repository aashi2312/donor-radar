import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import { useAuth } from './auth.jsx';
import Home from './pages/Home.jsx';
import LiveRequests from './pages/LiveRequests.jsx';
import PostRequest from './pages/PostRequest.jsx';
import RequestDetail from './pages/RequestDetail.jsx';
import Profile from './pages/Profile.jsx';
import MyRequests from './pages/MyRequests.jsx';
import Accepted from './pages/Accepted.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

// Pages that need a logged-in user redirect to /login and come back afterwards.
function Protected({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="page"><p className="muted">Loading...</p></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/requests" element={<LiveRequests />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/post" element={<Protected><PostRequest /></Protected>} />
          <Route path="/requests/:id" element={<Protected><RequestDetail /></Protected>} />
          <Route path="/my-requests" element={<Protected><MyRequests /></Protected>} />
          <Route path="/accepted" element={<Protected><Accepted /></Protected>} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="*" element={<div className="page"><h1>Page not found</h1></div>} />
        </Routes>
      </main>
      <footer className="footer">
        Donor Radar is a coordination tool, not medical advice. Always confirm eligibility with the blood bank or hospital.
      </footer>
    </>
  );
}
