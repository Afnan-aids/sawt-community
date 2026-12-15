// ======================================
// 1. إدارة البلاغات في localStorage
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

function isProcessingStatus(status) {
    return ["قيد المراجعة", "قيد المعالجة", "قيد التنفيذ"].includes(status);
}

function isSolvedStatus(status) {
    return ["تم الحل", "مكتمل", "تمت المعالجة"].includes(status);
}

function readImageAsDataURL(file) {
    return new Promise((resolve, reject) => {
        if (!file || !file.size) {
            resolve(null);
            return;
        }
        // حد أقصى تقريبي 1.5MB لتجنب امتلاء localStorage
        if (file.size > 1.5 * 1024 * 1024) {
            reject(new Error("حجم الصورة كبير جدًا. يرجى اختيار صورة أقل من 1.5 ميجابايت."));
            return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("تعذر قراءة ملف الصورة."));
        reader.readAsDataURL(file);
    });
}

// ======================================
// 2. إرسال نموذج البلاغ (report.html)
// ======================================
const reportForm = document.getElementById("reportForm");

if (reportForm) {
    reportForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const formData = new FormData(reportForm);
        const currentUser = JSON.parse(
            localStorage.getItem("sawtCurrentUser") || "null"
        );
        const successMessage = document.getElementById("successMessage");
        const imageFile = formData.get("image");

        let imageData = null;
        try {
            imageData = await readImageAsDataURL(imageFile);
        } catch (err) {
            if (successMessage) {
                successMessage.textContent = err.message;
                successMessage.style.color = "#FF6B6B";
            }
            return;
        }

        const report = {
            id: Date.now(),
            title: String(formData.get("title") || "").trim(),
            category: formData.get("category"),
            description: String(formData.get("description") || "").trim(),
            location: String(formData.get("location") || "").trim(),
            reporter: String(formData.get("reporter") || "").trim() || (currentUser ? currentUser.name : "مجهول"),
            userEmail: currentUser ? currentUser.email : null,
            image: imageData,
            status: "قيد المراجعة",
            date: new Date().toLocaleDateString("ar-YE")
        };

        const reports = getReports();
        reports.push(report);
        saveReports(reports);

        if (successMessage) {
            successMessage.textContent = "تم إرسال بلاغك بنجاح! شكرًا لمساهمتك.";
            successMessage.style.color = "#13B8A6";
        }

        reportForm.reset();
        displayReports();
        updateStatistics();
    });
}

// ======================================
// 3. عرض البلاغات (index.html)
// ======================================
function displayReports() {
    const reportsList = document.getElementById("reportsList");
    if (!reportsList) return;

    const reports = getReports();
    reportsList.innerHTML = "";

    if (reports.length === 0) {
        reportsList.innerHTML = "<p class='empty-state'>لا توجد بلاغات حتى الآن.</p>";
        return;
    }

    reports.slice().reverse().forEach(function (report) {
        const item = document.createElement("div");
        item.className = "report-item";

        const title = document.createElement("h3");
        title.textContent = report.title;

        const category = document.createElement("p");
        category.textContent = "التصنيف: " + (report.category || "عام");

        const location = document.createElement("p");
        location.textContent = "الموقع: " + (report.location || "غير محدد");

        const description = document.createElement("p");
        description.textContent = report.description || "";

        const status = document.createElement("p");
        status.className = "report-status";
        const currentStatus = report.status || "قيد المراجعة";

        if (isSolvedStatus(currentStatus)) {
            status.classList.add("status-solved");
        } else if (currentStatus === "قيد المراجعة") {
            status.classList.add("status-review");
        } else {
            status.classList.add("status-processing");
        }
        status.textContent = "الحالة: " + currentStatus;

        const date = document.createElement("p");
        date.textContent = "التاريخ: " + (report.date || "");

        item.append(title, category, location);
        if (description.textContent) item.append(description);

        if (report.image) {
            const img = document.createElement("img");
            img.src = report.image;
            img.alt = report.title || "صورة البلاغ";
            img.className = "report-image";
            img.loading = "lazy";
            item.append(img);
        }

        item.append(status, date);

        if (report.assignedOrganization) {
            const orgInfo = document.createElement("p");
            orgInfo.className = "assigned-org";
            orgInfo.textContent = "الجهة المتولية: " + report.assignedOrganization;
            item.append(orgInfo);
        }

        reportsList.appendChild(item);
    });
}

// ======================================
// 4. تحديث الإحصائيات (index.html)
// ======================================
function updateStatistics() {
    const reports = getReports();

    const total = reports.length;
    const pending = reports.filter(report => isProcessingStatus(report.status || "قيد المراجعة")).length;
    const solved = reports.filter(report => isSolvedStatus(report.status)).length;

    const totalElement = document.getElementById("totalReports");
    const pendingElement = document.getElementById("pendingReports");
    const solvedElement = document.getElementById("solvedReports");

    if (totalElement) totalElement.textContent = total;
    if (pendingElement) pendingElement.textContent = pending;
    if (solvedElement) solvedElement.textContent = solved;
}

// ======================================
// 5. تشغيل الدوال
// ======================================
displayReports();
updateStatistics();