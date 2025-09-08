import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
// import { FrappeProvider } from "frappe-react-sdk";
import { ToastContainer } from "react-toastify";
import { UserAuthenticationContextProvider } from "./hooks/useUserContext.jsx";
import { AllStateProviders } from "./hooks/allState.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    
      <UserAuthenticationContextProvider>
        <AllStateProviders>
          <App />
          <ToastContainer />
        </AllStateProviders>
      </UserAuthenticationContextProvider>
  </StrictMode>
);
