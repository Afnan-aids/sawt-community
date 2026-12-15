// ======================================
// 1. التحقق من حساب المنظمة الحالي
// ======================================
const currentUser = JSON.parse(
    localStorage.getItem("sawtCurrentUser") || "null"
);

if (!currentUser || currentUser.type !== "organization") {
    window.location.href = "login.html";
}

// ======================================
// 2. إدارة تخزين البلاغات
// ======================================
function getReports() {
    try {
        return JSON.parse(localStorage.getItem("sawtReports") || "[]");
    } catch (error) {
        console.error("خطأ في قراءة البلاغات:", error);
        return [];
    }
}

function saveReports(reports) {
    localStorage.setItem("sawtReports", JSON.stringify(reports));
}

// ======================================
// 3. دوال مساعدة (الحالة والحماية)
// ======================================
function isCompleted(status) {
    return ["تم الحل", "مكتمل", "تمت المعالجة"].includes(status);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };
        return entities[char];
    });
}

// ======================================
// 4. عرض اسم المنظمة
// ======================================
const organizationName = document.getElementById("organizationName");
if (currentUser && organizationName) {
    organizationName.textContent = currentUser.name;
}

// ======================================
// 5. عناصر DOM الرئيسية
// ======================================
const reportsList = document.getElementById("organizationReportsList");
const myReportsList = document.getElementById("myOrganizationReportsList");
const completedReportsList = document.getElementById("completedOrganizationReportsList");

// ======================================
// 6. عرض البلاغات وتحديث الإحصائيات
// ======================================
function displayOrganizationReports() {
    if (!reportsList || !myReportsList || !completedReportsList || !currentUser) {
        return;
    }

    const reports = getReports();

    // البلاغات المتاحة: غير مسندة لأي جهة وغير مكتملة
    const availableReports = reports.filter(
        report => !report.assignedTo && !isCompleted(report.status)
    );

    // بلاغات هذه المنظمة
    const myReports = reports.filter(
        report => report.assignedTo === currentUser.email
    );

    const activeReports = myReports.filter(report => !isCompleted(report.status));
    const completedReports = myReports.filter(report => isCompleted(report.status));

    // تحديث العدادات
    document.getElementById("availableCount").textContent = availableReports.length;
    document.getElementById("assignedCount").textContent = activeReports.length;
    document.getElementById("completedCount").textContent = completedReports.length;

    // أ) عرض البلاغات المتاحة
    if (availableReports.length === 0) {
        reportsList.innerHTML = "<p class='empty-state'>لا توجد بلاغات متاحة حاليًا.</p>";
    } else {
        reportsList.innerHTML = availableReports.map(report => `
            <div class="organization-report-card">
                <h3>${escapeHTML(report.title)}</h3>
                <p><strong>التصنيف:</strong> ${escapeHTML(report.category || "عام")}</p>
                <p><strong>الموقع:</strong> ${escapeHTML(report.location || "غير محدد")}</p>
                <p><strong>التفاصيل:</strong> ${escapeHTML(report.description)}</p>
                <p><strong>الحالة:</strong> ${escapeHTML(report.status || "جديد")}</p>
                <button type="button" class="take-report-btn" data-id="${escapeHTML(report.id)}">
                    تولّي هذا البلاغ
                </button>
            </div>
        `).join("");
    }

    // ب) عرض البلاغات قيد التنفيذ
    if (activeReports.length === 0) {
        myReportsList.innerHTML = "<p class='empty-state'>لا توجد بلاغات قيد التنفيذ حاليًا.</p>";
    } else {
        myReportsList.innerHTML = activeReports.map(report => `
            <div class="organization-report-card">
                <h3>${escapeHTML(report.title)}</h3>
                <p><strong>التصنيف:</strong> ${escapeHTML(report.category || "عام")}</p>
                <p><strong>الموقع:</strong> ${escapeHTML(report.location || "غير محدد")}</p>
                <p><strong>التفاصيل:</strong> ${escapeHTML(report.description)}</p>
                <p><strong>الحالة:</strong> ${escapeHTML(report.status)}</p>
                <div class="card-actions">
                    <button type="button" class="complete-report-btn" data-id="${escapeHTML(report.id)}">
                        تم إنجاز البلاغ
                    </button>
                    <button type="button" class="release-report-btn" data-id="${escapeHTML(report.id)}">
                        إلغاء التولّي
                    </button>
                </div>
            </div>
        `).join("");
    }

    // ج) عرض البلاغات المكتملة (تم تصحيح اسم المتغير هنا)
    if (completedReports.length === 0) {
        completedReportsList.innerHTML = "<p class='empty-state'>لا توجد بلاغات مكتملة حاليًا.</p>";
    } else {
        completedReportsList.innerHTML = completedReports.map(report => `
            <div class="organization-report-card completed-card">
                <h3>${escapeHTML(report.title)}</h3>
                <p><strong>التصنيف:</strong> ${escapeHTML(report.category || "عام")}</p>
                <p><strong>الموقع:</strong> ${escapeHTML(report.location || "غير محدد")}</p>
                <p><strong>الحالة:</strong> ${escapeHTML(report.status)}</p>
            </div>
        `).join("");
    }
}

// ======================================
// 7. التنقل بين الأقسام (Tabs)
// ======================================
const organizationStats = document.querySelectorAll(".organization-stat");
const reportSections = {
    available: document.getElementById("availableSection"),
    assigned: document.getElementById("assignedSection"),
    completed: document.getElementById("completedSection")
};

function showReportSection(sectionName) {
    Object.values(reportSections).forEach(section => {
        if (section) section.style.display = "none";
    });

    if (reportSections[sectionName]) {
        reportSections[sectionName].style.display = "block";
    }

    organizationStats.forEach(card => {
        card.classList.toggle("active", card.dataset.view === sectionName);
    });
}

organizationStats.forEach(card => {
    card.style.cursor = "pointer";
    card.addEventListener("click", function () {
        showReportSection(this.dataset.view);
    });
});

// عرض البلاغات المتاحة افتراضيًا
showReportSection("available");

// ======================================
// 8. تولّي بلاغ متاح
// ======================================
if (reportsList) {
    reportsList.addEventListener("click", function (event) {
        if (!event.target.classList.contains("take-report-btn")) return;

        const reportId = event.target.dataset.id;
        const reports = getReports();
        const report = reports.find(item => String(item.id) === String(reportId));

        if (!report || report.assignedTo) {
            alert("هذا البلاغ لم يعد متاحًا.");
            displayOrganizationReports();
            return;
        }

        report.assignedTo = currentUser.email;
        report.assignedOrganization = currentUser.name;
        report.status = "قيد التنفيذ";

        saveReports(reports);
        alert("تم تولّي البلاغ بنجاح!");
        displayOrganizationReports();
    });
}

// ======================================
// 9. إكمال البلاغ أو إلغاء تولّيه
// ======================================
if (myReportsList) {
    myReportsList.addEventListener("click", function (event) {
        const reportId = event.target.dataset.id;
        if (!reportId) return;

        // زر إكمال البلاغ
        if (event.target.classList.contains("complete-report-btn")) {
            const reports = getReports();
            const report = reports.find(item => String(item.id) === String(reportId));

            if (!report || report.assignedTo !== currentUser.email) {
                alert("لا يمكن إكمال هذا البلاغ.");
                return;
            }

            report.status = "مكتمل";
            saveReports(reports);
            alert("تم إكمال البلاغ بنجاح!");
            displayOrganizationReports();
        }

        // زر التراجع عن تولي البلاغ وإعادته للمتاح
        if (event.target.classList.contains("release-report-btn")) {
            if (!confirm("هل أنت متأكد من إلغاء تولّي هذا البلاغ وإعادته للقائمة المتاحة؟")) {
                return;
            }

            const reports = getReports();
            const report = reports.find(item => String(item.id) === String(reportId));

            if (!report || report.assignedTo !== currentUser.email) return;

            delete report.assignedTo;
            delete report.assignedOrganization;
            report.status = "جديد";

            saveReports(reports);
            displayOrganizationReports();
        }
    });
}

// ======================================
// 10. تسجيل الخروج وتشغيل اللوحة
// ======================================
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
        localStorage.removeItem("sawtCurrentUser");
        window.location.href = "login.html";
    });
}

displayOrganizationReports();