import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthProvider";
import { BannerProvider } from "./context/BannerProvider";
import { AppRouter } from "./routes/AppRouter";
import { SplashScreen } from "./components/ui/SplashScreen";

// Order matters: AuthProvider shows banners, so BannerProvider wraps it.
export default function App() {
  return (
    <BannerProvider>
      <SplashScreen />
      <AuthProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </AuthProvider>
    </BannerProvider>
  );
}
