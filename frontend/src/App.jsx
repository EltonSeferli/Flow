import AppRoutes from "./routes/AppRoutes";
import { BrowserRouter } from "react-router-dom";
import { SidebarProvider } from "./context/SidebarContext";
import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import { TranslateProvider } from "./context/TranslateContext";

function App() {
  return (
    <TranslateProvider>
      <BrowserRouter>
        <AuthProvider>
          <NotificationProvider>
            <SidebarProvider>
              <AppRoutes />
            </SidebarProvider>
          </NotificationProvider>
        </AuthProvider>
      </BrowserRouter>
    </TranslateProvider>
  );
}

export default App;
