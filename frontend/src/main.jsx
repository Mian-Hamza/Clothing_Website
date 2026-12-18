import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import "./index.css";
import "./utils/sounds.js";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        gutter={10}
        toastOptions={{
          duration: 3000,
          style: {
            background: "#171717",
            color: "#fff",
            borderRadius: "14px", /*999px for pill shape*/
            padding: "12px 18px",
            fontSize: "14px",
            boxShadow: "0 12px 32px -12px rgba(23, 23, 23, 0.45)",
          },
          success: { iconTheme: { primary: "#22C55E", secondary: "#FFFFFF" } },
          error: { iconTheme: { primary: "#F87171", secondary: "#171717" } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);