import React, { useState, useEffect } from "react";
import WelcomePage from "./components/WelcomePage";
import AuthPage from "./components/AuthPage";
import Dashboard from "./components/Dashboard";
import ChallengesPage from "./components/ChallengesPage";
import ChallengeDetailPage from "./components/ChallengeDetailPage";
import AdminDashboardPage from "./components/AdminDashboardPage";
import { supabase, getCurrentUser, signOut } from "./lib/supabase";

let profileFetchTimeout = null;

function App() {
  const [currentPage, setCurrentPage] = useState("welcome");
  const [user, setUser] = useState(null);
  const [currentChallengeId, setCurrentChallengeId] = useState(null);
  // Flag to prevent multiple profile fetches
  const [isFetchingProfile, setIsFetchingProfile] = useState(false);

  useEffect(() => {
    // Fuction to fetch the user's profile data
    const fetchUserProfile = async (userId, accessToken, userEmail) => {
      // Clear any existing timeout to "debounce" rapid calls
      if (profileFetchTimeout) {
        clearTimeout(profileFetchTimeout);
      }

      // Use a short delay to group multiple rapid calls into one
      profileFetchTimeout = setTimeout(async () => {
        setIsFetchingProfile(true);
        console.log("App.jsx: fetchUserProfile called for ID:", userId);
        const SUPABASE_URL = "https://ouhnqtoftiftwtzhgenv.supabase.co";
        const SUPABASE_ANON_KEY =
          "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91aG5xdG9mdGlmdHd0emhnZW52Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg1OTU2ODgsImV4cCI6MjA2NDE3MTY4OH0._SZPQfUGeq4bkraqzxe2CcgA2Z_qh9-X4BCf0SdY2O8";

        const requestUrl = `${SUPABASE_URL}/rest/v1/profiles?select=full_name,is_admin&id=eq.${userId}`;

        try {
          const response = await fetch(requestUrl, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${accessToken}`,
            },
          });

          if (!response.ok) {
            throw new Error(
              `HTTP Error ${response.status}: ${response.statusText}`,
            );
          }

          const responseBody = await response.json();

          if (responseBody && responseBody.length > 0) {
            const profile = responseBody[0];
            const isAdmin = profile.is_admin;
            const userName = profile.full_name || "User";

            // Set the full user object, including the email
            setUser({
              id: userId,
              email: userEmail, // Correctly get the email from the auth event/session
              name: userName,
              is_admin: isAdmin,
            });

            // Navigate based on admin status
            if (isAdmin) {
              setCurrentPage("adminDashboard");
            } else {
              setCurrentPage("dashboard");
            }
            console.log("App.jsx: User and profile set successfully.");
          } else {
            console.warn("App.jsx: No profile found for user ID:", userId);
            setUser(null);
            setCurrentPage("auth");
          }
        } catch (error) {
          console.error("App.jsx: Error fetching user profile:", error);
          setUser(null);
          setCurrentPage("auth");
        } finally {
          setIsFetchingProfile(false);
        }
      }, 100); // 100ms debounce delay
    };

    // This listener handles auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log("App.jsx: Auth event:", event, "session:", session);
        // Use a state guard to prevent multiple rapid profile fetches
        if (event === "SIGNED_IN" && session?.user && !isFetchingProfile) {
          fetchUserProfile(
            session.user.id,
            session.access_token,
            session.user.email, // Pass the user's email directly
          );
        } else if (event === "SIGNED_OUT") {
          console.log("App.jsx: User signed out.");
          setUser(null);
          setCurrentPage("welcome");
        }
      },
    );

    // Initial check for an active session on load
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session && session.user && !isFetchingProfile) {
        fetchUserProfile(
          session.user.id,
          session.access_token,
          session.user.email,
        );
      } else {
        setCurrentPage("welcome");
      }
    };

    checkSession();

    // Clean up the subscription and timeout on unmount
    return () => {
      authListener.subscription.unsubscribe();
      if (profileFetchTimeout) {
        clearTimeout(profileFetchTimeout);
      }
    };
  }, []); // Empty dependency array means this runs once on component mount

  const handleGetStarted = () => {
    setCurrentPage("auth");
  };

  const handleAuthSuccess = async (userData) => {
    console.log("Authentication successful:", userData);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      // Re-fetch profile to get full user data and correctly route
      fetchUserProfile(
        session.user.id,
        session.access_token,
        session.user.email,
      );
    }
  };

  const handleLogout = async () => {
    console.log("Attempting user logout...");
    const { error } = await signOut();
    if (error) {
      console.error("Error during Supabase logout:", error);
    } else {
      console.log("User logged out successfully from Supabase.");
    }
    // State is handled by the onAuthStateChange listener
  };

  const handleBackToWelcome = () => {
    setCurrentPage("welcome");
  };

  const handleNavigate = (destination, challengeId = null) => {
    setCurrentPage(destination);
    setCurrentChallengeId(challengeId);
  };

  const handleChallengeCompleted = (completedChallengeId) => {
    console.log("Challenge completed from detail page:", completedChallengeId);
    setCurrentPage("challenges");
    setCurrentChallengeId(null);
  };

  const renderCurrentPage = () => {
    // A simple guard to prevent rendering protected pages if user state is not ready
    if (
      !user &&
      (currentPage === "dashboard" ||
        currentPage === "challenges" ||
        currentPage === "challengeDetail" ||
        currentPage === "adminDashboard")
    ) {
      return (
        <AuthPage
          onSuccess={handleAuthSuccess}
          onBackToWelcome={handleBackToWelcome}
        />
      );
    }

    switch (currentPage) {
      case "welcome":
        return <WelcomePage onGetStarted={handleGetStarted} />;
      case "auth":
        return (
          <AuthPage
            onSuccess={handleAuthSuccess}
            onBackToWelcome={handleBackToWelcome}
          />
        );
      case "dashboard":
        return (
          <Dashboard
            user={user}
            onLogout={handleLogout}
            onNavigate={handleNavigate}
          />
        );
      case "challenges":
        return (
          <ChallengesPage
            user={user}
            onBack={() => handleNavigate("dashboard")}
            onNavigateToChallengeDetail={(id) =>
              handleNavigate("challengeDetail", id)
            }
          />
        );
      case "challengeDetail":
        return (
          <ChallengeDetailPage
            user={user}
            challengeId={currentChallengeId}
            onBack={() => handleNavigate("challenges")}
            onChallengeCompleted={handleChallengeCompleted}
          />
        );
      case "adminDashboard":
        return (
          <AdminDashboardPage
            user={user}
            onBack={() => handleNavigate("dashboard")}
          />
        );
      default:
        return <WelcomePage onGetStarted={handleGetStarted} />;
    }
  };

  return (
    <div
      style={{
        margin: 0,
        padding: 0,
        boxSizing: "border-box",
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
      }}
    >
      <style>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        html,
        body {
          margin: 0;
          padding: 0;
          width: 100%;
          height: 100%;
          overflow-x: hidden;
        }

        #root {
          width: 100%;
          height: 100%;
        }
      `}</style>

      <div
        style={{
          width: "100%",
          height: "100%",
          position: "relative",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {renderCurrentPage()}
      </div>
    </div>
  );
}

export default App;
