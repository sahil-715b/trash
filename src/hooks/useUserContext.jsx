import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { axiosInstance, BASE_URL } from "../utils/utiil.js"; 

const UserAuthenticationContext = createContext(null);

export const UserAuthenticationContextProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [applicant, setApplicant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applicantLoading, setApplicantLoading] = useState(false);
  const mountedRef = useRef(false);

  const buildMainUrl = (additionalUrl = "") =>
    `${BASE_URL ? BASE_URL : ""}${additionalUrl}`.replace(/([^:]\/)\/+/g, "$1");

  const fetchApplicant = useCallback(async (userId) => {
    if (!mountedRef.current || !userId) return null;
    
    setApplicantLoading(true);
    try {
      // Build URL with filters to find applicant linked to user
      const fields = JSON.stringify(["name", "first_name", "last_name", "email", "type", "user"]);
      const filters = JSON.stringify([["user", "=", userId]]);
      
      const url = buildMainUrl(`/api/resource/Applicant?fields=${encodeURIComponent(fields)}&filters=${encodeURIComponent(filters)}&limit=1`);
      
      const response = await axiosInstance.request({
        method: "GET",
        url,
      });

      const data = response?.data;
      
      if (!mountedRef.current) return data;

      if (data?.data && data.data.length > 0) {
        setApplicant(data.data[0]);
        return data.data[0];
      } else {
        setApplicant(null);
        return null;
      }
    } catch (error) {
      if (mountedRef.current) {
        console.error("Applicant fetch failed:", error);
        setApplicant(null);
      }
      throw error;
    } finally {
      if (mountedRef.current) setApplicantLoading(false);
    }
  }, []);

  const fetchUser = useCallback(async () => {
    if (!mountedRef.current) return null;
    setLoading(true);

    try {
      const url = buildMainUrl("/api/method/frappe.auth.get_logged_user");
      const response = await axiosInstance.request({
        method: "GET",
        url,
      });
      // axios response shape: { data, status, ... }
      const data = response?.data;

      if (!mountedRef.current) return data;

      if (data?.message) {
        setUser(data.message);
        
        // Fetch applicant data if user exists
        try {
          await fetchApplicant(data.message);
        } catch (applicantError) {
          console.warn("Could not fetch applicant data:", applicantError);
          // Don't throw here, user data is still valid
        }
      } else {
        setUser(null);
        setApplicant(null);
      }

      return data;
    } catch (error) {
      if (mountedRef.current) {
        console.error("Login check failed:", error);
        setUser(null);
        setApplicant(null);
      }
      throw error;
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [fetchApplicant]);

  useEffect(() => {
    mountedRef.current = true;

    // initial fetch
    fetchUser().catch(() => {
      /* already logged in console above */
    });

    return () => {
      mountedRef.current = false;
    };
  }, [fetchUser]);

  const refreshUser = useCallback(async () => {
    return fetchUser();
  }, [fetchUser]);

  const refreshApplicant = useCallback(async () => {
    if (user) {
      return fetchApplicant(user);
    }
    return null;
  }, [user, fetchApplicant]);

  const logout = useCallback(async () => {
    if (!mountedRef.current) return;
    setLoading(true);
    try {
      const url = buildMainUrl("/api/method/frappe.logout");
      await axiosInstance.request({
        method: "POST",
        url,
      });
    } catch (err) {
      console.warn("Logout request failed:", err);
    } finally {
      if (mountedRef.current) {
        setUser(null);
        setApplicant(null);
        setLoading(false);
      }
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      applicant,
      loading,
      applicantLoading,
      refreshUser,
      refreshApplicant,
      setUser,
      setApplicant,
      logout,
    }),
    [user, applicant, loading, applicantLoading, refreshUser, refreshApplicant, logout]
  );

  return (
    <UserAuthenticationContext.Provider value={value}>
      {children}
    </UserAuthenticationContext.Provider>
  );
};

export const useUserAuth = () => {
  const ctx = useContext(UserAuthenticationContext);
  if (!ctx) {
    throw new Error(
      "useUserAuth must be used inside UserAuthenticationContextProvider"
    );
  }
  return ctx;
};