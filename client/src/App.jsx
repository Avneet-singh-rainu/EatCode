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
import About from "./pages/About";
import Contact from "./pages/Contact";
import Profile from "./pages/Profile";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Admin from "./pages/Admin";
import AdminContentForm from "./pages/AdminContentForm";
import Stats from "./pages/Stats";
import Settings from "./pages/Settings";
import ScrollToTop from "./components/ScrollToTop";
import useVisitBeacon from "./hooks/useVisitBeacon";
import useZenMode from "./hooks/useZenMode";
import Toaster from "./components/Toaster";
import CommandPalette from "./components/CommandPalette";
import { ArticlePageSkeleton } from "./components/LoadingSkeletons";
import ServerWakeBanner from "./components/ServerWakeBanner";

const App = () => {
  const location = useLocation();
  const isAuthPage = location.pathname === "/login" || location.pathname === "/signup";
  const isHomePage = location.pathname === "/";
  const isInfoPage = location.pathname === "/about" || location.pathname === "/contact";
  const staticSeo = {
    "/": {
      title: "Learn Data Structures, Algorithms and Coding",
      description: "Learn DSA, explore programming guides and practise coding problems with EatCode.",
      structuredData: [
        { "@context": "https://schema.org", "@type": "WebSite", name: "EatCode" },
        { "@context": "https://schema.org", "@type": "Organization", name: "EatCode" },
      ],
    },
    "/topics": {
      title: "Explore Programming Topics and Learning Paths",
      description: "Explore structured learning paths, programming guides and coding problems across software development topics.",
      structuredData: {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "EatCode Learning Library",
      },
    },
    "/about": {
      title: "About EatCode",
      description: "Learn about EatCode, a learning platform for programming, data structures and algorithms.",
    },
    "/contact": {
      title: "Contact EatCode",
      description: "Get in touch with the EatCode team.",
    },
    "/login": {
      title: "Log in",
      description: "Log in to your EatCode account.",
      indexable: false,
    },
    "/signup": {
      title: "Create an account",
      description: "Create an EatCode account to track your learning and coding practice.",
      indexable: false,
    },
    "/profile": { title: "Your profile", indexable: false },
    "/settings": { title: "Account settings", indexable: false },
    "/admin": { title: "Administration", indexable: false },
    "/admin/stats": { title: "Administration statistics", indexable: false },
  };
  usePageSeo(staticSeo[location.pathname] || null);

  useVisitBeacon();
  useZenMode();
  return (
    <div className="ec-app-shell flex min-h-screen min-w-full flex-col relative">
      <ServerWakeBanner />
      {!isAuthPage && <Navbar />}
      <ScrollToTop />
      <div
        className={
          isAuthPage
            ? "ec-auth-route min-w-0 flex-1"
            : isHomePage
              ? "ec-home-route min-w-0 flex-1"
              : isInfoPage
                ? "ec-info-route min-w-0 flex-1"
                : "container min-w-full flex-1 p-4"
        }
      >
        <Suspense fallback={<ArticlePageSkeleton />}>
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
            <Route path="/admin/new" element={<AdminContentForm />} />
            <Route path="/admin/edit/:id" element={<AdminContentForm />} />
            <Route path="/admin/stats" element={<Stats />} />
          </Routes>
        </Suspense>
      </div>
      {!isAuthPage && !isHomePage && <Footer />}
      {!isAuthPage && <CommandPalette />}
      <Toaster />
    </div>
  );
};

export default App;
