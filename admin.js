// admin.js - Admin Logic for Animal Rescue Hub

class AdminManager {
  constructor() {
    this.cases = JSON.parse(localStorage.getItem("rescueCases")) || [];
    this.currentUser = localStorage.getItem("currentUser");
    this.editingCaseId = null;

    this.init();
  }

  init() {
    // Admin check
    if (!this.currentUser) {
      alert("Please login to access this page!");
      window.location.href = "auth.html";
      return;
    }

    this.bindEvents();
    this.renderStats();
    this.renderCases();
  }

  bindEvents() {
    document
      .getElementById("logoutBtn")
      .addEventListener("click", () => this.logout());
    document
      .getElementById("exportCsvBtn")
      .addEventListener("click", () => this.exportCases());
    document
      .getElementById("clearAllBtn")
      .addEventListener("click", () => this.clearAllCases());
    document
      .getElementById("adminEditForm")
      .addEventListener("submit", (e) => this.handleUpdateCase(e));
    document
      .getElementById("deleteCaseBtn")
      .addEventListener("click", () => this.handleDeleteCase());
    document
      .getElementById("closeModal")
      .addEventListener("click", () => this.closeModal());
  }

  renderStats() {
    const displayCases =
      this.currentUser === "admin"
        ? this.cases
        : this.cases.filter((c) => c.claimedBy === this.currentUser);

    const total = displayCases.length;
    const highSeverity = displayCases.filter(
      (c) => c.severity === "high",
    ).length;
    const newCases = displayCases.filter((c) => c.status === "new").length;

    document.getElementById("totalCases").textContent = total;
    document.getElementById("highSeverity").textContent = highSeverity;
    document.getElementById("newCases").textContent = newCases;
  }

  renderCases() {
    const tbody = document.getElementById("adminCasesBody");
    const displayCases =
      this.currentUser === "admin"
        ? this.cases
        : this.cases.filter((c) => c.claimedBy === this.currentUser);

    tbody.innerHTML = displayCases
      .map(
        (c) => `
      <tr>
        <td>${c.id.slice(-6)}</td>
        <td><img src="${c.image}" class="case-image" alt="Animal"></td>
        <td style="font-weight: 600;">${c.animalName || "Unknown"}</td>
        <td>${c.reportedBy || "Anonymous"}</td>
        <td>${c.address || c.lat?.toFixed(2) + ", " + c.lng?.toFixed(2)}</td>
        <td><span class="badge severity-${c.severity}">${c.severity.toUpperCase()}</span></td>
        <td><span class="badge status-${c.status}">${c.status.toUpperCase()}</span></td>
        <td>
          <button onclick="admin.editCase('${c.id}')" class="btn btn-secondary btn-sm" style="padding: 0.4rem 0.8rem; font-size: 0.8rem;">Edit</button>
          <button onclick="admin.deleteCase('${c.id}')" class="btn btn-danger btn-sm" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; margin-left: 0.5rem;">Delete</button>
        </td>
      </tr>
    `,
      )
      .join("");

    // Expose for onclick
    window.admin = this;
  }

  editCase(id) {
    this.editingCaseId = id;
    const c = this.cases.find((caseItem) => caseItem.id === id);
    if (c) {
      document.getElementById("editCaseId").value = id;
      document.getElementById("editStatus").value = c.status || "new";
      document.getElementById("editNotes").value = c.adminNotes || "";
      document.getElementById("adminEditModal").style.display = "block";
    }
  }

  deleteCase(id) {
    if (!confirm("Are you sure you want to delete this case?")) return;
    this.cases = this.cases.filter((c) => c.id !== id);
    this.saveAndRefresh();
  }

  handleUpdateCase(e) {
    e.preventDefault();
    if (!this.editingCaseId) return;

    const caseIndex = this.cases.findIndex((c) => c.id === this.editingCaseId);
    if (caseIndex !== -1) {
      this.cases[caseIndex].status =
        document.getElementById("editStatus").value;
      this.cases[caseIndex].adminNotes =
        document.getElementById("editNotes").value;
      this.saveAndRefresh();
      this.closeModal();
    }
  }

  handleDeleteCase() {
    if (!this.editingCaseId) return;
    const c = this.cases.find((x) => x.id === this.editingCaseId);
    if (this.currentUser !== "admin" && c.claimedBy !== this.currentUser) {
      alert("You can only delete cases you have claimed.");
      return;
    }

    if (!confirm("Are you sure you want to delete this case?")) return;

    this.cases = this.cases.filter((c) => c.id !== this.editingCaseId);
    this.saveAndRefresh();
    this.closeModal();
  }

  deleteCase(id) {
    const c = this.cases.find((x) => x.id === id);
    if (this.currentUser !== "admin" && c.claimedBy !== this.currentUser) {
      alert("You can only delete cases you have claimed.");
      return;
    }

    if (!confirm("Are you sure you want to delete this case?")) return;
    this.cases = this.cases.filter((c) => c.id !== id);
    this.saveAndRefresh();
  }

  saveAndRefresh() {
    localStorage.setItem("rescueCases", JSON.stringify(this.cases));
    this.renderStats();
    this.renderCases();
  }

  closeModal() {
    document.getElementById("adminEditModal").style.display = "none";
    this.editingCaseId = null;
  }

  logout() {
    localStorage.removeItem("currentUser");
    window.location.href = "index.html";
  }

  exportCases() {
    if (this.cases.length === 0) {
      alert("No cases to export.");
      return;
    }

    const headers = [
      "ID",
      "AnimalName",
      "ReportedBy",
      "Latitude",
      "Longitude",
      "Address",
      "Severity",
      "Status",
      "Timestamp",
      "Notes",
    ];
    const csvContent = [
      headers.join(","),
      ...this.cases.map((c) =>
        [
          c.id,
          `"${(c.animalName || "Unknown").replace(/"/g, '""')}"`,
          c.reportedBy || "Anonymous",
          c.lat,
          c.lng,
          `"${(c.address || "").replace(/"/g, '""')}"`,
          c.severity,
          c.status,
          c.timestamp,
          `"${(c.adminNotes || "").replace(/"/g, '""')}"`,
        ].join(","),
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `rescue_reports_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  clearAllCases() {
    if (this.currentUser !== "admin") {
      alert("Only the super admin can clear all cases.");
      return;
    }
    if (confirm("DANGER: This will delete ALL reports. Proceed?")) {
      this.cases = [];
      this.saveAndRefresh();
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new AdminManager();
});
