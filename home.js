const GEMINI_API_KEY = "AIzaSyCQu9-vzcv4y_CbthvpbRo3AuoZaGQxpns";

class HomeManager {
  constructor() {
    this.currentUser = localStorage.getItem("currentUser");
    this.cases = JSON.parse(localStorage.getItem("rescueCases")) || [];
    this.currentRole = "user"; // 'user' or 'volunteer'
    this.currentLocation = null;
    this.currentCase = null;
    this.map = null;

    this.init();
  }

  init() {
    this.updateNav();
    this.bindEvents();
    this.getCurrentLocation();
    this.initAnimations();
  }

  initAnimations() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
          }
        });
      },
      { threshold: 0.1 },
    );

    document.querySelectorAll(".section-animate").forEach((section) => {
      observer.observe(section);
    });
  }

  updateNav() {
    const userGreeting = document.getElementById("userGreeting");
    const userName = document.getElementById("userName");
    const loginLink = document.getElementById("loginLink");
    const logoutBtn = document.getElementById("logoutBtn");
    const roleToggle = document.getElementById("roleToggle");
    const adminLink = document.getElementById("adminLink");

    if (this.currentUser) {
      userGreeting.style.display = "inline-block";
      userName.textContent = this.currentUser;
      loginLink.style.display = "none";
      logoutBtn.style.display = "inline-block";
      roleToggle.style.display = "inline-block";

      if (this.currentUser === "admin") {
        adminLink.style.display = "inline-block";
      }
    } else {
      userGreeting.style.display = "none";
      loginLink.style.display = "inline-block";
      logoutBtn.style.display = "none";
      roleToggle.style.display = "none";
      adminLink.style.display = "none";
    }
  }

  bindEvents() {
    // Nav
    document
      .getElementById("logoutBtn")
      .addEventListener("click", () => this.logout());
    document
      .getElementById("roleToggle")
      .addEventListener("click", () => this.toggleRole());

    // Report Form
    document
      .getElementById("imageInput")
      .addEventListener("change", (e) => this.previewImage(e));
    document
      .getElementById("analyzeBtn")
      .addEventListener("click", () => this.analyzeImage());
    document
      .getElementById("reportForm")
      .addEventListener("submit", (e) => this.submitReport(e));

    document.querySelectorAll('input[name="condition"]').forEach((radio) => {
      radio.addEventListener("change", () => this.validateForm());
    });

    // Dashboard Filters
    document
      .getElementById("filterSearch")
      .addEventListener("input", () => this.filterCases());
    document
      .getElementById("filterSeverity")
      .addEventListener("change", () => this.filterCases());
    document
      .getElementById("clearFilters")
      .addEventListener("click", () => this.clearFilters());

    // Modal
    document
      .getElementById("closeMap")
      .addEventListener("click", () => this.closeMap());
    document
      .getElementById("confirmLocation")
      .addEventListener("click", () => this.confirmLocation());
  }

  logout() {
    localStorage.removeItem("currentUser");
    window.location.reload();
  }

  toggleRole() {
    this.currentRole = this.currentRole === "user" ? "volunteer" : "user";
    const reportSection = document.getElementById("reportSection");
    const dashboardSection = document.getElementById("dashboardSection");
    const roleToggle = document.getElementById("roleToggle");

    if (this.currentRole === "volunteer") {
      reportSection.style.display = "none";
      dashboardSection.style.display = "block";
      roleToggle.textContent = "Switch to Reporter";
      this.renderCases();
    } else {
      reportSection.style.display = "block";
      dashboardSection.style.display = "none";
      roleToggle.textContent = "Switch to Volunteer";
    }
  }

  getCurrentLocation() {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.currentLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
      },
      () => {
        this.currentLocation = { lat: 26.1445, lng: 91.7362 }; // Default Guwahati
      },
    );
  }

  previewImage(e) {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const preview = document.getElementById("imagePreview");
        preview.src = ev.target.result;
        preview.style.display = "block";
        this.validateForm();
      };
      reader.readAsDataURL(file);
    }
  }

  validateForm() {
    const hasImage = document.getElementById("imageInput").files.length > 0;
    const hasCondition = document.querySelector(
      'input[name="condition"]:checked',
    );
    document.getElementById("analyzeBtn").disabled = !(
      hasImage && hasCondition
    );
  }

  async analyzeImage() {
    const loadingOverlay = document.getElementById("loadingOverlay");
    loadingOverlay.style.display = "flex";

    if (GEMINI_API_KEY === "AIzaSyCQu9-vzcv4y_CbthvpbRo3AuoZaGQxpns") {
      setTimeout(() => {
        this.simulateAnalysis();
        loadingOverlay.style.display = "none";
      }, 1500);
      return;
    }

    const file = document.getElementById("imageInput").files[0];
    const condition = document.querySelector(
      'input[name="condition"]:checked',
    ).value;
    const reader = new FileReader();

    reader.onload = async () => {
      const base64 = reader.result.split(",")[1];
      const prompt = `Analyze this animal image. 
      Species: [detect species]
      Condition: [detailed description]
      Health Probability: [percentage 0-100]
      Health Guidance: [Provide 2-3 sentences of first aid or home guidance for this specific animal and condition]
      
      Respond in this EXACT JSON format:
      {
        "summary": "...",
        "healthProbability": 85,
        "guidance": "...",
        "severity": "high/medium/low"
      }
      
      Condition reported by user: ${condition}.`;

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    { inline_data: { mime_type: file.type, data: base64 } },
                  ],
                },
              ],
            }),
          },
        );

        const data = await response.json();
        loadingOverlay.style.display = "none";
        let aiResult;
        try {
          const textResponse = data.candidates[0].content.parts[0].text.trim();
          // Extract JSON if Gemini wraps it in markdown blocks
          const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
          aiResult = JSON.parse(jsonMatch ? jsonMatch[0] : textResponse);
        } catch (parseErr) {
          console.error("Failed to parse Gemini JSON:", parseErr);
          aiResult = {
            summary: data.candidates[0].content.parts[0].text.trim(),
            healthProbability: 50,
            guidance:
              "Unable to generate specific guidance. Please consult a vet.",
            severity: this.classifySeverity(
              data.candidates[0].content.parts[0].text,
              condition,
            ),
          };
        }
        this.showAnalysisResult(aiResult, condition);
      } catch (err) {
        loadingOverlay.style.display = "none";
        alert("AI analysis failed. Falling back to manual report.");
        console.error(err);
        this.simulateAnalysis();
      }
    };
    reader.readAsDataURL(file);
  }

  simulateAnalysis() {
    const condition = document.querySelector(
      'input[name="condition"]:checked',
    ).value;
    const aiResult = {
      summary: `Animal observed as ${condition}. Manual report initiated since AI is unavailable.`,
      healthProbability: 60,
      guidance:
        "Keep the animal warm and quiet. Provide water if it can swallow.",
      severity: this.classifySeverity(condition, condition),
    };
    this.showAnalysisResult(aiResult, condition);
  }

  showAnalysisResult(aiResult, condition) {
    const severity =
      aiResult.severity || this.classifySeverity(aiResult.summary, condition);
    const badge = document.getElementById("severityBadge");

    badge.textContent = severity.toUpperCase();
    badge.className = `badge severity-${severity}`;

    document.getElementById("aiSummary").textContent = aiResult.summary;
    document.getElementById("healthProbability").textContent =
      aiResult.healthProbability || "--";
    document.getElementById("healthGuidance").textContent =
      aiResult.guidance || "No specific guidance available.";

    document.getElementById("recommendation").textContent =
      this.getRecommendation(severity);
    document.getElementById("analysisResult").style.display = "block";

    this.currentCase = {
      summary: aiResult.summary,
      healthProbability: aiResult.healthProbability,
      guidance: aiResult.guidance,
      severity,
      condition,
      image: document.getElementById("imagePreview").src,
    };
  }

  classifySeverity(summary, condition) {
    const text = (summary + " " + condition).toLowerCase();
    if (
      ["bleeding", "broken", "unconscious", "hit", "severe"].some((k) =>
        text.includes(k),
      )
    )
      return "high";
    if (["limping", "weak", "thin", "wounds"].some((k) => text.includes(k)))
      return "medium";
    return "low";
  }

  getRecommendation(severity) {
    if (severity === "high")
      return "🚨 URGENT: Rescuers are being notified. Stay clear but keep eye contact if safe.";
    if (severity === "medium")
      return "⚠️ Moderate help needed. Water or food may be provided if animal is calm.";
    return "👀 Observation recommended. Report again if condition changes.";
  }

  submitReport(e) {
    e.preventDefault();
    if (!this.currentUser) {
      alert("Please login to submit a report.");
      window.location.href = "auth.html";
      return;
    }

    const manualAddress = document.getElementById("manualAddress").value.trim();
    if (manualAddress) {
      this.confirmLocation(manualAddress);
    } else {
      this.openMap();
    }
  }

  openMap() {
    document.getElementById("mapModal").style.display = "block";
    if (!this.map) {
      this.map = L.map("map").setView(
        [this.currentLocation.lat, this.currentLocation.lng],
        15,
      );
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(
        this.map,
      );
      this.marker = L.marker(
        [this.currentLocation.lat, this.currentLocation.lng],
        { draggable: true },
      ).addTo(this.map);
    } else {
      this.map.setView(
        [this.currentLocation.lat, this.currentLocation.lng],
        15,
      );
      this.marker.setLatLng([
        this.currentLocation.lat,
        this.currentLocation.lng,
      ]);
    }
  }

  closeMap() {
    document.getElementById("mapModal").style.display = "none";
  }

  confirmLocation(manualAddress = null) {
    let lat, lng;
    if (manualAddress) {
      lat = this.currentLocation ? this.currentLocation.lat : 26.1445;
      lng = this.currentLocation ? this.currentLocation.lng : 91.7362;
    } else {
      const pos = this.marker.getLatLng();
      lat = pos.lat;
      lng = pos.lng;
    }

    const animalName = document.getElementById("animalName").value.trim();

    const newCase = {
      id: Date.now().toString(),
      animalName: animalName || "Unknown Animal",
      image: this.currentCase.image,
      aiSummary: this.currentCase.summary,
      healthProbability: this.currentCase.healthProbability,
      guidance: this.currentCase.guidance,
      severity: this.currentCase.severity,
      condition: this.currentCase.condition,
      lat: lat,
      lng: lng,
      address: manualAddress || "Map Pinned Location",
      status: "new",
      timestamp: new Date().toISOString(),
      reportedBy: this.currentUser,
    };

    this.cases.unshift(newCase);
    localStorage.setItem("rescueCases", JSON.stringify(this.cases));

    alert("Rescue report submitted! Rescuers in Guwahati have been alerted.");
    if (!manualAddress) this.closeMap();

    document.getElementById("reportForm").reset();
    document.getElementById("imagePreview").style.display = "none";
    document.getElementById("analysisResult").style.display = "none";
    this.currentCase = null;
    this.validateForm();
  }

  // Dashboard logic
  renderCases(filtered = this.cases) {
    const tbody = document.getElementById("casesBody");
    tbody.innerHTML = filtered
      .map(
        (c) => `
      <tr>
        <td>${c.id.slice(-6)}</td>
        <td><img src="${c.image}" class="case-image"></td>
        <td style="font-weight: 600;">${c.animalName || "Unknown"}</td>
        <td>${c.address || c.lat.toFixed(2) + ", " + c.lng.toFixed(2)}</td>
        <td title="${c.guidance || ""}">${c.healthProbability || "--"}%</td>
        <td><span class="badge severity-${c.severity}">${c.severity.toUpperCase()}</span></td>
        <td><span class="badge status-${c.status}">${c.status.toUpperCase()}</span></td>
        <td>
          <button 
            onclick="home.claimCase('${c.id}')" 
            class="btn btn-primary btn-sm" 
            ${c.status !== "new" ? "disabled" : ""}
            style="${c.status !== "new" ? "opacity: 0.6; cursor: not-allowed;" : ""}"
          >
            ${c.status === "new" ? "Claim" : "Claimed"}
          </button>
          ${
            c.status === "claimed" && c.claimedBy === this.currentUser
              ? `<button onclick="home.deleteCase('${c.id}')" class="btn btn-danger btn-sm" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; margin-top: 0.5rem; width: 100%;">Delete</button>`
              : ""
          }
        </td>
      </tr>
    `,
      )
      .join("");
    window.home = this;
  }

  claimCase(id) {
    const c = this.cases.find((x) => x.id === id);
    if (c) {
      c.status = "claimed";
      c.claimedBy = this.currentUser; // Track who claimed it
      localStorage.setItem("rescueCases", JSON.stringify(this.cases));
      this.renderCases();
      alert("Case claimed! Check your assigned rescues.");
    }
  }

  deleteCase(id) {
    if (!confirm("Are you sure you want to delete this case?")) return;
    this.cases = this.cases.filter((c) => c.id !== id);
    localStorage.setItem("rescueCases", JSON.stringify(this.cases));
    this.renderCases();
  }

  filterCases() {
    const search = document.getElementById("filterSearch").value.toLowerCase();
    const severity = document.getElementById("filterSeverity").value;

    const filtered = this.cases.filter((c) => {
      return (
        c.aiSummary.toLowerCase().includes(search) &&
        (!severity || c.severity === severity)
      );
    });
    this.renderCases(filtered);
  }

  clearFilters() {
    document.getElementById("filterSearch").value = "";
    document.getElementById("filterSeverity").value = "";
    this.renderCases();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new HomeManager();
});
