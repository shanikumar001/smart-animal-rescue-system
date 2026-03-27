// auth.js - Authentication Logic for Animal Rescue Hub

class AuthManager {
  constructor() {
    this.authForm = document.getElementById("authForm");
    this.authTitle = document.getElementById("authTitle");
    this.authSubtitle = document.getElementById("authSubtitle");
    this.registerMode = document.getElementById("registerMode");
    this.authMessage = document.getElementById("authMessage");

    this.init();
  }

  init() {
    // Check if already logged in
    const currentUser = localStorage.getItem("currentUser");
    if (currentUser) {
      window.location.href = "index.html"; // Already logged in, redirect home
    }

    this.registerMode.addEventListener("change", () => this.toggleMode());
    this.authForm.addEventListener("submit", (e) => this.handleAuth(e));
  }

  toggleMode() {
    const isRegister = this.registerMode.checked;
    this.authTitle.textContent = isRegister ? "Create Account" : "Welcome Back";
    this.authSubtitle.textContent = isRegister
      ? "Join our community and start saving animal lives today."
      : "Login to your account to continue saving lives.";
  }

  async handleAuth(e) {
    e.preventDefault();
    const username = document.getElementById("username").value.trim();
    const passwordRaw = document.getElementById("password").value;
    const isRegister = this.registerMode.checked;

    if (!username || !passwordRaw) return;

    const password = this.hashPassword(passwordRaw);
    const users = JSON.parse(localStorage.getItem("rescueUsers")) || {};

    // Hardcoded Admin
    const ADMIN_PASSWORD_HASH = this.hashPassword("admin");

    if (isRegister) {
      if (username === "admin") {
        this.showMessage("The 'admin' username is reserved.");
        return;
      }
      if (users[username]) {
        this.showMessage("Username already exists.");
        return;
      }
      users[username] = password;
      localStorage.setItem("rescueUsers", JSON.stringify(users));
      this.showMessage("Registration successful! Logging you in...", "success");
      setTimeout(() => this.loginUser(username), 1500);
    } else {
      // Login logic
      if (username === "admin") {
        if (password === ADMIN_PASSWORD_HASH) {
          this.loginUser("admin");
        } else {
          this.showMessage("Invalid admin credentials.");
        }
        return;
      }

      if (users[username] === password) {
        this.loginUser(username);
      } else {
        this.showMessage("Invalid username or password.");
      }
    }
  }

  hashPassword(password) {
    // Simple hash for demo (use proper in prod)
    return btoa(password);
  }

  showMessage(msg, type = "error") {
    this.authMessage.textContent = msg;
    this.authMessage.style.display = "block";
    this.authMessage.style.color =
      type === "success" ? "var(--success)" : "var(--danger)";
  }

  loginUser(username) {
    localStorage.setItem("currentUser", username);
    // Redirect to home page
    window.location.href = "index.html";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new AuthManager();
});
