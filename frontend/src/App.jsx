import { useState, useEffect } from "react";
import HomePage from "./pages/HomePage";
import CameraPage from "./pages/CameraPage";
import UploadPage from "./pages/UploadPage";
import TutorPage from "./pages/TutorPage";
import HistoryPage from "./pages/HistoryPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import Navbar from "./components/Navbar";
import "./App.css";

export default function App() {
  const [page, setPage] = useState("home");
  const [highContrast, setHighContrast] = useState(false);
  const [largeText, setLargeText] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("high-contrast", highContrast);
    document.body.classList.toggle("large-text", largeText);
  }, [highContrast, largeText]);

  const renderPage = () => {
    switch (page) {
      case "home":     return <HomePage setPage={setPage} />;
      case "camera":   return <CameraPage />;
      case "upload":   return <UploadPage />;
      case "tutor":    return <TutorPage />;
      case "history":  return <HistoryPage />;
      case "analytics":return <AnalyticsPage />;
      default:         return <HomePage setPage={setPage} />;
    }
  };

  return (
    <div className="app-root">
      <Navbar
        page={page}
        setPage={setPage}
        highContrast={highContrast}
        setHighContrast={setHighContrast}
        largeText={largeText}
        setLargeText={setLargeText}
      />
      <main className="app-main">
        {renderPage()}
      </main>
    </div>
  );
}
