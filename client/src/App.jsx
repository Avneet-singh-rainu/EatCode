import "./index.css";
import { Suspense } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { Routes, Route, useLocation } from "react-router-dom";
import usePageSeo from "./hooks/usePageSeo";
import Home from "./pages/Home";
import Topics from "./pages/Topics";
import TrackTopics from "./pages/TrackTopics";
import CodeEditor from "./components/CodeEditor";
import DashBoard from "./components/DashBoard";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Profile from "./pages/Profile";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Admin from "./pages/Admin";
import Stats from "./pages/Stats";
import Settings from "./pages/Settings";
import ScrollToTop from "./components/ScrollToTop";
import useVisitBeacon from "./hooks/useVisitBeacon";
import useZenMode from "./hooks/useZenMode";
import Toaster from "./components/Toaster";
import CommandPalette from "./components/CommandPalette";

const App = () => {
  useVisitBeacon();
  useZenMode();
  return (
    <div className="ec-app-shell flex min-h-screen min-w-full flex-col relative">
      <Navbar />
      <ScrollToTop />
      <div className="container min-w-full flex-1 p-4">
        <Suspense fallback={<div>...loading your content</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/topics" element={<Topics />} />
            <Route path="/topics/:track" element={<TrackTopics />} />
            <Route
              path="/topics/:track/:topic/:question"
              element={<CodeEditor />}
            />
            {/* legacy deep links */}
            <Route
              path="/topics/:topicname/:question"
              element={<CodeEditor />}
            />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/admin/stats" element={<Stats />} />
          </Routes>
        </Suspense>
      </div>
      <Footer />
      <CommandPalette />
      <Toaster />
    </div>
  );
};

export default App;
