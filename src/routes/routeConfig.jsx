import React, { lazy, Suspense } from "react";

import { GridIcon, BoxIcon, UserCircle2Icon, Mountain } from "lucide-react";
import AppLayout from "../components/App/AppLayout";
import Questions from "../components/App/pages/Questions";
import AuthLayout  from "../components/Auth/AuthLayout";
import ProtectedRoute from "./ProtectedRoute";
import QuestionRenderer from "../components/ui/Question/QuestionRenderer";


const baseURL = window.location.origin;
const isLocalhost = baseURL.includes("localhost");
const AuthProtect = (component) => {
  return isLocalhost ? component : <ProtectedRoute>{component}</ProtectedRoute>;
};

export const routeConfig = [
  {
    path: "/",
    element: AuthProtect(<AppLayout />),
    children: [
      { index: true, element: <Questions />, meta: { title: "Questions", icon: GridIcon, showInSidebar: true, order: 1 } },
      { path: "question", element: <QuestionRenderer />, meta: { title: "Question", icon: UserCircle2Icon, showInSidebar: false } },
      
    ],
  },

  {
    path: "/auth",
    element: <AuthLayout />,
    children: [
      { index: true, element:<p>Login</p>, meta: { title: "Login", showInSidebar:false } },
      { path: "logout", element:<AuthProtect><p>Logout</p></AuthProtect>, meta: { title: "Logout", showInSidebar: false } },
    ],
  },

  // 404
  {
    path: "*",
    element: (
      <p>Not Found Page</p>
    ),
  },
];
