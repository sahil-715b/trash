import React, { useContext, useState, useEffect } from "react";
import { useNavigate, Outlet, useLocation } from "react-router";

import Sidebar from "../ui/Sidebar";
import Topbar from "../ui/TopBar";
import { useUserAuth } from "../../hooks/useUserContext";
import { AllStates } from "../../hooks/allState";
// Removed unused useResource import

export default function AppLayout() {
  const { 
    user, 
    applicant, 
    loading: userLoading,
    applicantLoading, 
    refreshUser, 
    logout 
  } = useUserAuth();
  
  
  
  // const { allState, setAllState } = useContext(AllStates);
  console.warn(user);
  
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  // -------- USER -----------
  const sidebarToggle = () => {
    setOpen(true);
    setCollapsed(false);
  };

  // Use useEffect for navigation to prevent render issues
  useEffect(() => {
    if (!userLoading && !user) {
      navigate("/auth");
    }
  }, [user, userLoading, navigate]);

  // Show loading state while checking authentication
  if (userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Loading User...</p>
        </div>
      </div>
    );
  }

  // Early return after useEffect - don't render if no user
  if (!user) {
    return null; // Navigation will happen via useEffect
  }

  return (
    <div className="min-h-screen flex bg-primary">
      <div className="">
        <Sidebar
          open={open}
          setOpen={setOpen}
          setCollapsed={setCollapsed}
          collapsed={collapsed}
          theme="light"
        />
      </div>

      <div className="flex-1 flex flex-col p-6">
        <div className="sticky top-0">
          <Topbar
            onMenuClick={sidebarToggle}
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((v) => !v)}
            user={applicant} 
            logout={logout}
            applicantLoading={applicantLoading}
          />
        </div>
        <main className="p-6 bg-background min-h-[calc(100vh-64px)] rounded-b-md">
          {/* Show applicant loading indicator if needed */}
          {applicantLoading && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                <span className="text-blue-700 text-sm">Loading applicant data...</span>
              </div>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}