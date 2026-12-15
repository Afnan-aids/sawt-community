// ======================================
// 1. Check admin access
// ======================================

const currentUser = JSON.parse(
    localStorage.getItem("sawtCurrentUser") || "null"
);

if (!currentUser || currentUser.type !== "admin") {
    alert("ليس لديك صلاحية الدخول إلى لوحة الإدارة.");
    window.location.href = "login.html";
}

// ======================================
// 2. Admin logout
// ======================================

const adminLogoutBtn = document.getElementById("adminLogoutBtn");

if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener("click", function () {
        localStorage.removeItem("sawtCurrentUser");
        window.location.href = "login.html";
    });
}

// ======================================
// 3. Storage helpers
// ======================================

function getUsers() {
    try {
        return JSON.parse(localStorage.getItem("sawtUsers") || "[]");
    } catch (error) {
        return [];
    }
}

function getReports() {
    try {
        return JSON.parse(localStorage.getItem("sawtReports") || "[]");
    } catch (error) {
        return [];
    }
}

function saveReports(reports) {
    localStorage.setItem("sawtReports", JSON.stringify(reports));
}

function isReportCompleted(status) {
    return ["تم الحل", "مكتمل", "تمت المعالجة"].includes(status);
}

// ======================================
// 4. Protect displayed text
// ======================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function getStatusBadgeClass(status) {
    const current = status || "قيد المراجعة";
    if (isReportCompleted(current)) return "status-solved";
    if (current === "قيد المراجعة") return "status-review";
    return "status-processing";
}

// ======================================
// 5. Display organization requests & organized reports table
// ======================================

const searchInput = document.getElementById("adminReportSearch");
const statusFilterSelect = document.getElementById("adminStatusFilter");
const adminReportsList = document.getElementById("adminReportsList");

function renderAdminReportsTable(reports) {
    if (!adminReportsList) return;

    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const selectedStatus = statusFilterSelect ? statusFilterSelect.value : "all";

    const filteredReports = reports.slice().reverse().filter(report => {
        const status = report.status || "قيد المراجعة";

        const matchesStatus =
            selectedStatus === "all" ||
            (selectedStatus === "مكتمل" ? isReportCompleted(status) : status === selectedStatus);

        const searchableText = [
            report.title,
            report.category,
            report.location,
            report.reporter,
            report.assignedOrganization
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        const matchesQuery = !query || searchableText.includes(query);

        return matchesStatus && matchesQuery;
    });

    if (filteredReports.length === 0) {
        adminReportsList.innerHTML = "<p class='empty-state'>لا توجد بلاغات مطابقة للبحث أو التصفية الحالية.</p>";
        return;
    }

    const rowsHtml = filteredReports.map((report, index) => {
        const status = report.status || "قيد المراجعة";
        const badgeClass = getStatusBadgeClass(status);
        const orgName = report.assignedOrganization || "غير مسند";
        const reporterName = report.reporter || "مجهول";
        const dateText = report.date || "—";

        return `
            <tr>
                <td>${index + 1}</td>
                <td>
                    <strong>${escapeHTML(report.title || "بلاغ بدون عنوان")}</strong>
                    ${report.description ? `<div class="table-subtext">${escapeHTML(report.description)}</div>` : ""}
                </td>
                <td>${escapeHTML(report.category || "عام")}</td>
                <td>${escapeHTML(report.location || "غير محدد")}</td>
                <td>${escapeHTML(reporterName)}</td>
                <td>${escapeHTML(orgName)}</td>
                <td>${escapeHTML(dateText)}</td>
                <td>
                    <span class="report-status ${badgeClass}">${escapeHTML(status)}</span>
                </td>
                <td>
                    <button type="button" class="delete-report-btn" data-id="${escapeHTML(report.id)}">
                        حذف
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    adminReportsList.innerHTML = `
        <table class="admin-reports-table">
            <thead>
                <tr>
                    <th>#</th>
                    <th>البلاغ والتفاصيل</th>
                    <th>التصنيف</th>
                    <th>الموقع</th>
                    <th>المبلّغ</th>
                    <th>الجهة المتولية</th>
                    <th>التاريخ</th>
                    <th>الحالة</th>
                    <th>إجراء</th>
                </tr>
            </thead>
            <tbody>
                ${rowsHtml}
            </tbody>
        </table>
    `;
}

function displayOrganizationRequests() {
    const users = getUsers();
    const reports = getReports();

    const pendingOrganizations = users.filter(user =>
        user.type === "organization" &&
        user.status === "pending"
    );

    const approvedOrganizations = users.filter(user =>
        user.type === "organization" &&
        user.status === "active"
    );

    const pendingCountEl = document.getElementById("pendingOrganizationsCount");
    const approvedCountEl = document.getElementById("approvedOrganizationsCount");
    const totalReportsEl = document.getElementById("totalReportsCount");

    if (pendingCountEl) pendingCountEl.textContent = pendingOrganizations.length;
    if (approvedCountEl) approvedCountEl.textContent = approvedOrganizations.length;
    if (totalReportsEl) totalReportsEl.textContent = reports.length;

    const list = document.getElementById("pendingOrganizationsList");

    if (list) {
        if (pendingOrganizations.length === 0) {
            list.innerHTML = "<p class='empty-state'>لا توجد طلبات تسجيل جديدة حاليًا.</p>";
        } else {
            let html = "";

            pendingOrganizations.forEach(function (org) {
                html += "<div class='admin-organization-card'>";
                html += "<h3>" + escapeHTML(org.name) + "</h3>";
                html += "<p><strong>البريد الإلكتروني:</strong> " + escapeHTML(org.email) + "</p>";
                html += "<p><strong>الحالة:</strong> بانتظار الموافقة</p>";
                html += "<div class='card-actions'>";
                html += "<button type='button' class='approve-org-btn' data-email='" +
                    escapeHTML(org.email) + "'>قبول المنظمة</button>";
                html += "<button type='button' class='reject-org-btn' data-email='" +
                    escapeHTML(org.email) + "'>رفض الطلب</button>";
                html += "</div>";
                html += "</div>";
            });

            list.innerHTML = html;
        }
    }

    renderAdminReportsTable(reports);
}

// ======================================
// 6. Approve or reject organization
// ======================================

const pendingListEl = document.getElementById("pendingOrganizationsList");

if (pendingListEl) {
    pendingListEl.addEventListener("click", function (event) {
        const email = event.target.dataset.email;
        if (!email) return;

        const users = getUsers();
        const organization = users.find(user =>
            user.email === email &&
            user.type === "organization"
        );

        if (!organization || organization.status !== "pending") {
            return;
        }

        if (event.target.classList.contains("approve-org-btn")) {
            organization.status = "active";
            alert("تم اعتماد المنظمة بنجاح!");
        } else if (event.target.classList.contains("reject-org-btn")) {
            organization.status = "rejected";
            alert("تم رفض طلب المنظمة.");
        } else {
            return;
        }

        localStorage.setItem("sawtUsers", JSON.stringify(users));
        displayOrganizationRequests();
    });
}

// ======================================
// 7. Search, filter & delete reports
// ======================================

if (searchInput) {
    searchInput.addEventListener("input", function () {
        renderAdminReportsTable(getReports());
    });
}

if (statusFilterSelect) {
    statusFilterSelect.addEventListener("change", function () {
        renderAdminReportsTable(getReports());
    });
}

if (adminReportsList) {
    adminReportsList.addEventListener("click", function (event) {
        if (!event.target.classList.contains("delete-report-btn")) return;

        const reportId = event.target.dataset.id;
        if (!reportId) return;

        if (!confirm("هل أنت متأكد من حذف هذا البلاغ نهائيًا؟")) return;

        const updatedReports = getReports().filter(
            item => String(item.id) !== String(reportId)
        );
        saveReports(updatedReports);
        displayOrganizationRequests();
    });
}

// ======================================
// 8. Start admin dashboard
// ======================================

displayOrganizationRequests();