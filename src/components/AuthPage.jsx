import React, { useState } from "react";
import { supabase } from "../lib/supabase"; // Import supabase client

const AuthPage = ({ onBackToWelcome, onSuccess }) => {
  // Renamed onBack to onBackToWelcome for clarity
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState(null); // New state for Supabase auth errors

  const styles = {
    container: {
      minHeight: "100vh",
      width: "100%",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      position: "relative",
      overflow: "hidden",
      margin: 0,
      padding: 0,
      boxSizing: "border-box",
    },

    backgroundAnimation: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: `
        radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.3) 0%, transparent 50%),
        radial-gradient(circle at 80% 20%, rgba(255, 119, 198, 0.3) 0%, transparent 50%),
        radial-gradient(circle at 40% 40%, rgba(120, 219, 255, 0.3) 0%, transparent 50%)
      `,
      animation: "float 15s ease-in-out infinite",
      opacity: 0.8,
    },

    authBox: {
      background: "rgba(255, 255, 255, 0.95)",
      backdropFilter: "blur(20px)",
      borderRadius: "20px",
      padding: "40px",
      boxShadow: "0 20px 50px rgba(0, 0, 0, 0.2)",
      textAlign: "center",
      width: "90%",
      maxWidth: "450px",
      zIndex: 1,
      position: "relative",
      animation: "slideUp 0.6s ease-out",
    },

    backButton: {
      position: "absolute",
      top: "20px",
      left: "20px",
      background: "none",
      border: "none",
      fontSize: "2rem",
      cursor: "pointer",
      color: "#764ba2",
      padding: "5px",
      borderRadius: "50%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transition: "transform 0.2s ease-in-out, background 0.2s ease-in-out",
      zIndex: 2,
    },
    backButtonHover: {
      background: "rgba(118, 75, 162, 0.1)",
      transform: "translateX(-5px)",
    },

    title: {
      fontSize: "2.5rem",
      fontWeight: "700",
      color: "#333",
      marginBottom: "25px",
      letterSpacing: "-0.05em",
      background: "linear-gradient(90deg, #667eea, #764ba2)",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
    },

    form: {
      display: "flex",
      flexDirection: "column",
      gap: "20px",
      textAlign: "left",
    },

    inputGroup: {
      marginBottom: "10px",
    },

    label: {
      display: "block",
      marginBottom: "8px",
      fontWeight: "600",
      color: "#555",
      fontSize: "0.95rem",
    },

    input: {
      width: "100%",
      padding: "14px 18px",
      border: "1px solid #ddd",
      borderRadius: "10px",
      fontSize: "1rem",
      color: "#333",
      outline: "none",
      transition: "border-color 0.3s ease, box-shadow 0.3s ease",
      boxSizing: "border-box",
    },
    inputFocus: {
      borderColor: "#764ba2",
      boxShadow: "0 0 0 3px rgba(118, 75, 162, 0.2)",
    },
    inputError: {
      borderColor: "#e53e3e",
      boxShadow: "0 0 0 3px rgba(229, 62, 62, 0.2)",
    },

    button: {
      width: "100%",
      padding: "15px",
      background: "linear-gradient(90deg, #667eea, #764ba2)",
      color: "#fff",
      border: "none",
      borderRadius: "10px",
      fontSize: "1.1rem",
      fontWeight: "700",
      cursor: "pointer",
      transition:
        "transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out, opacity 0.3s ease",
      boxShadow: "0 10px 20px rgba(0, 0, 0, 0.1)",
      marginTop: "15px",
    },
    buttonHover: {
      transform: "translateY(-2px)",
      boxShadow: "0 12px 25px rgba(0, 0, 0, 0.2)",
    },
    buttonDisabled: {
      opacity: 0.6,
      cursor: "not-allowed",
      transform: "none",
      boxShadow: "none",
    },

    toggleText: {
      marginTop: "25px",
      fontSize: "0.95rem",
      color: "#555",
    },

    toggleLink: {
      color: "#764ba2",
      fontWeight: "600",
      cursor: "pointer",
      textDecoration: "none",
      transition: "color 0.2s ease",
    },
    toggleLinkHover: {
      color: "#5a3b8e",
    },

    errorMessage: {
      color: "#e53e3e",
      fontSize: "0.85rem",
      marginTop: "5px",
      textAlign: "left",
    },

    successMessage: {
      color: "#48bb78",
      fontSize: "0.95rem",
      marginTop: "10px",
      textAlign: "center",
    },

    // Global animations
    "@keyframes float": {
      "0%": { transform: "translateY(0px)" },
      "50%": { transform: "translateY(-15px)" },
      "100%": { transform: "translateY(0px)" },
    },
    "@keyframes slideUp": {
      "0%": { transform: "translateY(50px)", opacity: 0 },
      "100%": { transform: "translateY(0)", opacity: 1 },
    },
  };

  const [backButtonHovered, setBackButtonHovered] = useState(false);
  const [buttonHovered, setButtonHovered] = useState(false);
  const [toggleLinkHovered, setToggleLinkHovered] = useState(false);

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setErrors({});
    setAuthError(null); // Clear auth error on mode toggle
    setFormData({
      email: "",
      password: "",
      confirmPassword: "",
      name: isLogin ? formData.name : "", // Keep name if already entered for signup
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    // Clear error for the specific input as user types
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
    // Clear auth error when user starts typing after an error
    if (authError) {
      setAuthError(null);
    }
  };

  const validateForm = () => {
    let newErrors = {};
    if (!formData.email) {
      newErrors.email = "Email is required.";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Email address is invalid.";
    }
    if (!formData.password) {
      newErrors.password = "Password is required.";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters.";
    }

    if (!isLogin) {
      if (!formData.name) {
        newErrors.name = "Name is required.";
      }
      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match.";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    setAuthError(null); // Clear previous auth errors
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      if (isLogin) {
        // Supabase Sign In
        const { data, error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });

        if (error) throw error;

        // On successful login, fetch user profile
        // We now fetch 'full_name' from the profiles table
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("full_name") // Select 'full_name' instead of '*'
          .eq("id", data.user.id)
          .single();

        if (profileError) {
          console.error("Error fetching profile:", profileError);
          // If profile not found for existing auth user, might need to handle this
          throw new Error("User profile not found. Please contact support.");
        }

        console.log("User signed in:", data.user);
        console.log("User profile:", profileData);

        onSuccess({
          id: data.user.id,
          email: data.user.email,
          name: profileData.full_name || "User", // Use full_name from profile or default
        });
      } else {
        // Supabase Sign Up
        const { data, error } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            data: {
              full_name: formData.name, // Store name directly in auth metadata (optional, good for display)
            },
          },
        });

        if (error) throw error;

        // If signup is successful, also create a profile entry in your 'profiles' table
        // This is crucial because your Dashboard expects a 'name' which is in the 'profiles' table
        if (data.user) {
          const { error: profileError } = await supabase
            .from("profiles")
            .insert([
              {
                id: data.user.id,
                full_name: formData.name, // CORRECTED: Changed 'name' to 'full_name'
                // REMOVED: email: data.user.email, as it's not in your profiles table
              },
            ]);

          if (profileError) {
            console.error("Error creating user profile:", profileError);
            // Handle profile creation error separately, maybe delete auth user or prompt user to retry
            // For now, we'll just log and still proceed if auth user was created.
            // In a real app, you might want to roll back the auth user creation.
            setAuthError(
              "Account created, but profile failed. Please try logging in or contact support."
            );
            setIsLoading(false);
            return; // Stop here if profile creation failed
          }
          console.log("User profile created:", {
            id: data.user.id,
            full_name: formData.name,
          }); // CORRECTED: Changed 'name' to 'full_name'

          // Inform user to check email if email confirmation is required by Supabase
          if (data.user && !data.user.confirmed_at) {
            setAuthError(
              "Registration successful! Please check your email to confirm your account before logging in."
            );
          } else {
            // Directly log in if no email confirmation is required (e.g., if you disabled it in Supabase settings)
            onSuccess({
              id: data.user.id,
              email: data.user.email,
              name: formData.name, // This 'name' is passed to Dashboard, so it should be formData.name
            });
          }
        } else {
          // This case might happen if email confirmation is on and user needs to confirm first.
          setAuthError(
            "Registration successful! Please check your email to confirm your account."
          );
        }
      }
    } catch (error) {
      console.error("Authentication error:", error);
      setAuthError(error.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <style jsx global>{`
        @keyframes float {
          0% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-15px);
          }
          100% {
            transform: translateY(0px);
          }
        }
        @keyframes slideUp {
          0% {
            transform: translateY(50px);
            opacity: 0;
          }
          100% {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>
      <div style={styles.container}>
        <div style={styles.backgroundAnimation}></div>

        <button
          style={{
            ...styles.backButton,
            ...(backButtonHovered ? styles.backButtonHover : {}),
          }}
          onMouseEnter={() => setBackButtonHovered(true)}
          onMouseLeave={() => setBackButtonHovered(false)}
          onClick={onBackToWelcome}
        >
          ←
        </button>

        <div style={styles.authBox}>
          <h2 style={styles.title}>
            {isLogin ? "Welcome Back" : "Join UniDesign"}
          </h2>

          <div style={styles.form}>
            {authError && <div style={styles.errorMessage}>{authError}</div>}{" "}
            {/* Display Supabase auth errors here */}
            {!isLogin && (
              <div style={styles.inputGroup}>
                <label htmlFor="name" style={styles.label}>
                  Name
                </label>
                <input
                  type="text"
                  name="name"
                  id="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  style={{
                    ...styles.input,
                    ...(errors.name ? styles.inputError : {}),
                  }}
                  placeholder="Your Name"
                />
                {errors.name && (
                  <div style={styles.errorMessage}>{errors.name}</div>
                )}
              </div>
            )}
            <div style={styles.inputGroup}>
              <label htmlFor="email" style={styles.label}>
                Email
              </label>
              <input
                type="email"
                name="email"
                id="email"
                value={formData.email}
                onChange={handleInputChange}
                style={{
                  ...styles.input,
                  ...(errors.email ? styles.inputError : {}),
                }}
                placeholder="you@example.com"
              />
              {errors.email && (
                <div style={styles.errorMessage}>{errors.email}</div>
              )}
            </div>
            <div style={styles.inputGroup}>
              <label htmlFor="password" style={styles.label}>
                Password
              </label>
              <input
                type="password"
                name="password"
                id="password"
                value={formData.password}
                onChange={handleInputChange}
                style={{
                  ...styles.input,
                  ...(errors.password ? styles.inputError : {}),
                }}
                placeholder="Strong password"
              />
              {errors.password && (
                <div style={styles.errorMessage}>{errors.password}</div>
              )}
            </div>
            {!isLogin && (
              <div style={styles.inputGroup}>
                <label htmlFor="confirmPassword" style={styles.label}>
                  Confirm Password
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  id="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  style={{
                    ...styles.input,
                    ...(errors.confirmPassword ? styles.inputError : {}),
                  }}
                  placeholder="Confirm your password"
                />
                {errors.confirmPassword && (
                  <div style={styles.errorMessage}>
                    {errors.confirmPassword}
                  </div>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={handleSubmit}
              style={{
                ...styles.button,
                ...(isLoading ? styles.buttonDisabled : {}),
              }}
              disabled={isLoading}
              onMouseEnter={(e) => setButtonHovered(true)}
              onMouseLeave={(e) => setButtonHovered(false)}
            >
              {isLoading
                ? isLogin
                  ? "Signing In..."
                  : "Creating Account..."
                : isLogin
                ? "Sign In"
                : "Create Account"}
            </button>
          </div>

          <p style={styles.toggleText}>
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <span
              style={{
                ...styles.toggleLink,
                ...(toggleLinkHovered ? styles.toggleLinkHover : {}),
              }}
              onClick={toggleMode}
              onMouseEnter={() => setToggleLinkHovered(true)}
              onMouseLeave={() => setToggleLinkHovered(false)}
            >
              {isLogin ? "Sign up" : "Sign in"}
            </span>
          </p>
        </div>
      </div>
    </>
  );
};

export default AuthPage;
