import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthProvider";
import { BannerProvider } from "./context/BannerProvider";
import { AppRouter } from "./routes/AppRouter";

// Order matters: AuthProvider shows banners, so BannerProvider wraps it.
export default function App() {
  return (
    <BannerProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </AuthProvider>
    </BannerProvider>
  );
}
