// Login functionality
const API_BASE = "/api";

document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const togglePassword = document.getElementById("togglePassword");
  const passwordInput = document.getElementById("password");
  const loginButton = document.getElementById("loginButton");
  const errorMessage = document.getElementById("errorMessage");

  // Toggle password visibility
  togglePassword.addEventListener("click", () => {
    const type =
      passwordInput.getAttribute("type") === "password" ? "text" : "password";
    passwordInput.setAttribute("type", type);
    togglePassword.querySelector("i").classList.toggle("fa-eye");
    togglePassword.querySelector("i").classList.toggle("fa-eye-slash");
  });

  // Handle form submission
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const rememberMe = document.getElementById("rememberMe").checked;

    // Hide error message
    errorMessage.style.display = "none";

    // Show loading state
    loginButton.disabled = true;
    loginButton.querySelector(".button-text").style.display = "none";
    loginButton.querySelector(".button-loader").style.display = "inline-block";

    try {
      // Hash password (in production, this should be done securely)
      // For now, we'll send it as-is and let the server handle hashing
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          Email: email,
          PasswordHash: password, // In production, hash this client-side or use OAuth
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (data.success && data.data) {
        // Store authentication token
        const token = data.data.token;
        const user = data.data.user;

        // Store in localStorage (or sessionStorage for session-only)
        if (rememberMe) {
          localStorage.setItem("auth_token", token);
          localStorage.setItem("user_data", JSON.stringify(user));
        } else {
          sessionStorage.setItem("auth_token", token);
          sessionStorage.setItem("user_data", JSON.stringify(user));
        }

        // Redirect to dashboard
        window.location.href = "/dashboard/";
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.error("Login error:", error);
      errorMessage.textContent =
        error.message || "Login failed. Please check your credentials.";
      errorMessage.style.display = "block";

      // Reset button state
      loginButton.disabled = false;
      loginButton.querySelector(".button-text").style.display = "inline";
      loginButton.querySelector(".button-loader").style.display = "none";
    }
  });

  // Check if already logged in
  const token =
    localStorage.getItem("auth_token") || sessionStorage.getItem("auth_token");
  if (token) {
    // Verify token and redirect if valid
    verifyToken(token);
  }
});

async function verifyToken(token) {
  try {
    const response = await fetch(`${API_BASE}/auth/verify?token=${token}`);
    const data = await response.json();

    if (data.success) {
      window.location.href = "/dashboard/";
    }
  } catch (error) {
    // Token invalid, stay on login page
    console.log("Token verification failed");
  }
}
