import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
// Every page's styles load up front, in this exact order, so pages that are
// downloaded later (see App.jsx) still look the same. Keep polish/premium last.
import "./tools/tools.css";
import "./install/install.css";
import "./components/levels.css";
import "./pages/landing.css";
import "./desk/desk.css";
import "./stories/stories.css";
import "./stories/extras.css";
import "./stories/cinema.css";
import "./surprise/surprise.css";
import "./sins/sins.css";
import "./daily/daily.css";
import "./pages/home.css";
import "./academy/academy.css";
import "./quran/quran.css";
import "./hadith/hadith.css";
import "./worship/worship.css";
import "./compete/arena.css";
import "./community/community.css";
import "./spaces/spaces.css";
import "./notify/notify.css";
import App from "./App.jsx";
import { UserStateProvider } from "./state/userState.jsx";
import { AuthProvider } from "./state/auth.jsx";
import "./styles.css";
import "./polish.css";
import "./premium.css";
import "./pages/prizes.css";
import "./gifts/gifts.css";
import "./life/life.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <UserStateProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </UserStateProvider>
    </BrowserRouter>
  </StrictMode>
);

// Install support (PWA): lets people add DeenNest to their home screen and open it offline.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
