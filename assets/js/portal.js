"use strict";

/* =========================================================
   NABD ACADEMY STUDENT PORTAL v14
   Stable Auth + Recovery + Courses + Certificates + Claims
   ========================================================= */

const $ = selector => document.querySelector(selector);

const state = {
  user: null,
  profile: null,
  academicPath: null,
  courses: [],
  enrollments: [],
  certificates: [],
  claims: [],
  recoveryMode: false
};


/* =========================================================
   HELPERS
   ========================================================= */

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[ch]));
}


function normalizeCertificateId(value = "") {
  return String(value)
    .trim()
    .toUpperCase();
}


function setStatus(element, message = "", type = "") {
  if (!element) return;

  element.textContent = message;
  element.classList.remove("error", "success");

  if (type) {
    element.classList.add(type);
  }
}


function setButtonLoading(
  button,
  loading,
  loadingText,
  normalText
) {
  if (!button) return;

  button.disabled = loading;
  button.textContent = loading
    ? loadingText
    : normalText;
}


function showLoader(show = true) {
  const loader = $("#portalLoader");

  if (!loader) return;

  loader.classList.toggle("active", show);
}


function hideAllAuthViews() {
  $("#signInView")?.classList.remove("active");
  $("#signUpView")?.classList.remove("active");
  $("#forgotPasswordView")?.classList.remove("active");
  $("#resetPasswordView")?.classList.remove("active");
}


function showAuth() {
  window.NABDClassroom?.clear();
  clearStudyDesk();
  showLoader(false);

  $("#authSection")
    ?.removeAttribute("hidden");

  $("#dashboardSection")
    ?.classList
    .remove("active");
}


function showDashboard() {
  showLoader(false);

  $("#authSection")
    ?.setAttribute("hidden", "");

  $("#dashboardSection")
    ?.classList
    .add("active");
}


function normalizeProgress(value, allowFraction = false) {
  let progress = Number(value);

  if (!Number.isFinite(progress)) {
    progress = 0;
  }

  if (allowFraction && progress > 0 && progress <= 1) {
    progress *= 100;
  }

  return Math.min(100, Math.max(0, progress));
}


// Reserve a displayed 100% for progress that has actually reached completion.
function displayProgress(percent) {
  return percent >= 100 ? 100 : Math.min(99, Math.round(percent));
}

function enrollmentProgress(enrollment) {
  if (enrollment.progress_percent != null) {
    return normalizeProgress(enrollment.progress_percent);
  }
  if (enrollment.progress != null) {
    // Older records may store progress as a fraction of the course.
    return normalizeProgress(enrollment.progress, true);
  }
  return normalizeProgress(enrollment.completion_percent ?? enrollment.percentage ?? 0);
}


function enrollmentStatus(enrollment) {
  return String(
    enrollment.status ||
    enrollment.enrollment_status ||
    "active"
  ).trim();
}


function getProfileName(profile, user) {
  return (
    profile?.full_name ||
    profile?.name ||
    profile?.display_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "Student"
  );
}


/* =========================================================
   AUTH SCREENS
   ========================================================= */

function openSignIn() {
  state.recoveryMode = false;

  showAuth();
  hideAllAuthViews();

  $("#normalAuthArea")
    ?.removeAttribute("hidden");

  $("#signInView")
    ?.classList
    .add("active");

  $("#signInTab")
    ?.classList
    .add("active");

  $("#signUpTab")
    ?.classList
    .remove("active");

  if ($("#authHeading")) {
    $("#authHeading").textContent =
      "Welcome back";
  }

  if ($("#authIntro")) {
    $("#authIntro").textContent =
      "Sign in to access your courses and certificates.";
  }

  setStatus($("#signInStatus"), "");
}


function openSignUp() {
  state.recoveryMode = false;

  showAuth();
  hideAllAuthViews();

  $("#normalAuthArea")
    ?.removeAttribute("hidden");

  $("#signUpView")
    ?.classList
    .add("active");

  $("#signUpTab")
    ?.classList
    .add("active");

  $("#signInTab")
    ?.classList
    .remove("active");

  if ($("#authHeading")) {
    $("#authHeading").textContent =
      "Create account";
  }

  if ($("#authIntro")) {
    $("#authIntro").textContent =
      "Use the same email you used in course registration.";
  }

  setStatus($("#signUpStatus"), "");
}


function openForgotPassword() {
  state.recoveryMode = false;

  showAuth();
  hideAllAuthViews();

  $("#normalAuthArea")
    ?.setAttribute("hidden", "");

  $("#forgotPasswordView")
    ?.classList
    .add("active");

  if ($("#authHeading")) {
    $("#authHeading").textContent =
      "Password recovery";
  }

  if ($("#authIntro")) {
    $("#authIntro").textContent =
      "Reset access to your NABD Academy account.";
  }

  const email =
    $("#signInEmail")
      ?.value
      .trim() || "";

  if (
    email &&
    $("#forgotPasswordEmail")
  ) {
    $("#forgotPasswordEmail").value =
      email;
  }

  setStatus(
    $("#forgotPasswordStatus"),
    ""
  );
}


function openResetPassword() {
  dashboardRequest++;
  state.recoveryMode = true;

  showAuth();
  hideAllAuthViews();

  $("#normalAuthArea")
    ?.setAttribute("hidden", "");

  $("#resetPasswordView")
    ?.classList
    .add("active");

  if ($("#authHeading")) {
    $("#authHeading").textContent =
      "Set new password";
  }

  if ($("#authIntro")) {
    $("#authIntro").textContent =
      "Choose a new password for your student account.";
  }
}


/* =========================================================
   LOAD PROFILE
   ========================================================= */

async function loadProfile(user) {
  if (!window.nabdSupabase || !user) {
    return null;
  }

  try {
    const { data, error } =
      await window.nabdSupabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

    if (!error && data) {
      return data;
    }

  } catch (error) {
    console.warn(
      "Profile lookup failed:",
      error
    );
  }

  return null;
}


/* =========================================================
   LOAD COURSES
   ========================================================= */

async function loadAllCourses() {
  if (!window.nabdSupabase) {
    return [];
  }

  try {
    const { data, error } =
      await window.nabdSupabase
        .from("courses")
        .select("*")
        .order("created_at");

    if (error) {
      console.warn(error);
      return [];
    }

    return Array.isArray(data)
      ? data
      : [];

  } catch (error) {
    console.error(error);
    return [];
  }
}


/* =========================================================
   LOAD ENROLLMENTS
   ========================================================= */

async function loadEnrollments(user) {
  if (!window.nabdSupabase || !user) {
    return [];
  }

  try {
    const { data, error } =
      await window.nabdSupabase
        .from("enrollments")
        .select("*")
        .eq("student_id", user.id)
        .order(
          "enrolled_at",
          { ascending: false }
        );

    if (error) {
      console.warn(error);
      return [];
    }

    return Array.isArray(data)
      ? data
      : [];

  } catch (error) {
    console.error(error);
    return [];
  }
}


/* =========================================================
   LOAD CERTIFICATES
   ========================================================= */

async function loadCertificates(user) {
  if (!window.nabdSupabase || !user) {
    return [];
  }

  try {
    const { data, error } =
      await window.nabdSupabase
        .from("certificates")
        .select("*")
        .eq("student_id", user.id)
        .order(
          "issue_date",
          { ascending: false }
        );

    if (error) {
      console.warn(error);
      return [];
    }

    return Array.isArray(data)
      ? data
      : [];

  } catch (error) {
    console.error(error);
    return [];
  }
}


/* =========================================================
   LOAD CLAIMS
   ========================================================= */

async function loadClaims(user, fallback = []) {
  if (!user?.id) return [];
  if (!window.nabdSupabase) return fallback;

  try {
    const { data, error } =
      await window.nabdSupabase
        .from("certificate_claims")
        .select("certificate_id,status")
        .eq("student_id", user.id)
        .order(
          "created_at",
          { ascending: false }
        );

    if (error) {
      console.warn(error);
      return fallback;
    }

    return Array.isArray(data)
      ? data
      : fallback;

  } catch (error) {
    console.error(error);
    return fallback;
  }
}


/* =========================================================
   COURSE MATCH
   ========================================================= */

function findCourseForEnrollment(enrollment) {
  if (!enrollment?.course_id) {
    return null;
  }

  return (
    state.courses.find(
      course =>
        String(course.id) ===
        String(enrollment.course_id)
    ) || null
  );
}


function academicText(ar,en) {
  return document.documentElement.lang === "ar" ? ar : en;
}
function renderAcademicPath(result) {
  const section = $("#academicSetup");
  if (!section) return;
  const label = $("#studentAcademicLabel");
  const course = $("#studentSubjectLink");
  const form = $("#academicSetupForm");
  const retry = $("#academicSetupRetry");
  const message = $("#academicSetupMessage");
  const labelText = window.NABDAcademicPath?.label(result, document.documentElement.lang) || "";
  label.textContent = labelText;
  label.hidden = !labelText;
  course.hidden = !labelText;
  const catalogue = $("#academicCatalog");
  const rows = $("#academicCatalogCourses");
  if (catalogue && rows) {
    catalogue.hidden = !labelText;
    rows.replaceChildren();
    if (labelText) {
      const available = state.courses.filter(c => c.status === "active");
      if (!available.length) rows.textContent = academicText("ما في مساقات منشورة لهذا التخصص حاليًا.", "No courses are published for this specialty yet.");
      for (const subject of available) {
        const link = document.createElement("a");
        link.href = "course.html?id=" + encodeURIComponent(subject.slug || "");
        link.textContent = academicText(subject.title_ar || subject.title_en, subject.title_en || subject.title_ar);
        rows.append(link);
      }
    }
  }
  section.hidden = !!labelText;
  form.hidden = result !== null;
  retry.hidden = result !== undefined;
  if (!labelText) {
    message.textContent = result === null
      ? academicText("اختيار التخصص يحدد المساقات التي يمكنك دخولها. للتصحيح لاحقًا تواصل مع الإدارة.", "Your specialty controls course access. Contact the academy if it needs correcting.")
      : academicText("لم نتمكن من التحقق من مسارك. أعد المحاولة. لن نعرض مساقات غير مؤكدة.", "Could not verify your study path. Retry; unverified courses are not shown.");
  }
}
async function saveExistingAcademicPath(event) {
  event.preventDefault();
  const owner = state.user;
  const button = event.currentTarget.querySelector("button");
  if (!owner || button.disabled || state.academicPath !== null) return;
  button.disabled = true;
  try {
    if(!await window.NABDAcademicPath.isAvailable(window.nabdSupabase,$("#existingMajor").value))throw new Error("ACADEMIC_MAJOR_UNAVAILABLE");
    const saved = await window.NABDAcademicPath.choose(window.nabdSupabase,$("#existingMajor").value,$("#existingYear").value);
    if (state.user !== owner) return;
    await loadDashboard(owner);
    if (state.user === owner && (saved.major_code !== $("#existingMajor").value || saved.academic_year !== Number($("#existingYear").value)))
      setStatus($("#studentAcademicLabel"),window.NABDAcademicPath.label(saved,document.documentElement.lang));
  } catch {
    if (state.user === owner) $("#academicSetupMessage").textContent =
      academicText("تعذّر حفظ الاختيار. تحقق من الاتصال وحاول مجددًا.", "Could not save your choice. Check your connection and retry.");
  } finally { button.disabled = false; }
}
if (typeof MutationObserver !== "undefined") new MutationObserver(() => {
  if (state.user && $("#dashboardSection")?.classList.contains("active")) {
    renderAcademicPath(state.academicPath);
    renderStudyDesk();
    applyCourseFilters();
  }
}).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});

/* =========================================================
   RENDER HEADER
   ========================================================= */

function renderStudentHeader() {
  const name =
    getProfileName(
      state.profile,
      state.user
    );

  if ($("#studentName")) {
    $("#studentName").textContent =
      name;
  }

  if ($("#studentEmail")) {
    $("#studentEmail").textContent =
      state.user?.email || "";
  }
}


/* =========================================================
   RENDER METRICS
   ========================================================= */

function renderMetrics() {
  const enrollments =
    state.enrollments;

  const completed =
    enrollments.filter(enrollment => {
      const status =
        enrollmentStatus(
          enrollment
        ).toLowerCase();

      const progress =
        enrollmentProgress(
          enrollment
        );

      return (
        status === "completed" ||
        status === "complete" ||
        progress >= 100
      );
    }).length;


  let average = 0;

  if (enrollments.length) {
    const total =
      enrollments.reduce(
        (sum, enrollment) =>
          sum +
          enrollmentProgress(
            enrollment
          ),
        0
      );

    average = displayProgress(total / enrollments.length);
  }


  if ($("#metricCourses")) {
    $("#metricCourses").textContent =
      enrollments.length;
  }

  if ($("#metricCompleted")) {
    $("#metricCompleted").textContent =
      completed;
  }

  if ($("#metricCertificates")) {
    $("#metricCertificates").textContent =
      state.certificates.length;
  }

  if ($("#metricProgress")) {
    $("#metricProgress").textContent =
      `${average}%`;
  }

  if ($("#courseSummary")) {
    $("#courseSummary").textContent =
      enrollments.length
        ? `${enrollments.length} enrolled course${enrollments.length === 1 ? "" : "s"}`
        : "No enrolled courses yet";
  }
}


/* =========================================================
   RENDER COURSES
   ========================================================= */

// The study desk uses already-scoped enrollment records; it never requests
// extra student data or changes progress, approval, exams, or credentials.
function studyStatus(enrollment) {
  const status = String(enrollment.status || enrollment.enrollment_status || "").trim().toLowerCase();
  if (["completed","complete"].includes(status)) return "complete";
  if (!["active","approved","enrolled"].includes(status)) return "other";
  const progress = enrollmentProgress(enrollment);
  return progress >= 100 ? "complete" : progress > 0 ? "progress" : "ready";
}
function clearStudyDesk() {
  const link = $("#studentContinueLink"), text = $("#studentContinueText");
  if (!link || !text) return;
  text.textContent = "";
  link.setAttribute("href","#student-course-section");
  link.textContent = academicText("عرض مساقاتي","View my courses");
  $("#studentContinueProgress").hidden = true;
  $("#studentCourseFilters").hidden = true;
  $("#studentCourseQuery").value = "";
  $("#studentCourseState").value = "all";
  $("#studentCourseCount").textContent = "";
}
function renderStudyDesk() {
  const link = $("#studentContinueLink"), text = $("#studentContinueText"), bar = $("#studentContinueProgress");
  if (!link || !text || !bar) return;
  const eligible = state.enrollments.filter(row => {
    const course = findCourseForEnrollment(row);
    return course?.status === "active" && ["progress","ready"].includes(studyStatus(row));
  });
  // Rows are already newest-enrollment first. Prefer a started course without
  // claiming to know which lesson or course was last opened.
  const match = eligible.find(row => studyStatus(row) === "progress") || eligible[0];
  if (!match) {
    const pathNeeded = !state.academicPath;
    const review = !!state.enrollments.length && state.enrollments.every(row => studyStatus(row)==="complete");
    const showCatalogue = !review && !state.enrollments.length && !!state.academicPath;
    link.href = pathNeeded ? "#academicSetup" : showCatalogue ? "#academicCatalog" : "#student-course-section";
    link.textContent = pathNeeded ? academicText("إعداد المسار الدراسي","Set up your study path")
      : showCatalogue ? academicText("تصفّح مساقات تخصصك","Explore specialty courses") : academicText("عرض مساقاتي","View my courses");
    text.textContent = pathNeeded ? academicText("أكمل إعداد مسارك أولًا لعرض المساقات المتاحة لك.","Set up your study path to see your available courses.")
      : review ? academicText("أكملت مساقاتك المسجلة. تقدر ترجع لمراجعتها بأي وقت.","You’ve completed your enrolled courses. You can revisit them at any time.")
      : showCatalogue ? academicText("ستظهر مساقاتك هنا عند اعتماد تسجيلك.","Your courses will appear once enrollment is approved.")
      : academicText("لا يوجد مساق نشط للاستئناف الآن. راجع حالة تسجيلك أدناه.","There’s no active course to resume. Check your enrollment status below.");
    text.removeAttribute("dir");
    bar.hidden = true;
    return;
  }
  const course = findCourseForEnrollment(match);
  const progress = enrollmentProgress(match);
  text.textContent = academicText(course.title_ar || course.title_en || course.title || "مساق أكاديمية نبض",
    course.title_en || course.title || course.title_ar || "NABD Academy course");
  text.dir = "auto";
  link.href = "course.html?id=" + encodeURIComponent(course.slug || course.id || match.course_id);
  link.textContent = progress > 0 ? academicText("تابع المساق","Continue course") : academicText("ابدأ المساق","Start course");
  $("#studentContinueValue").value = progress;
  $("#studentContinueProgressLabel").textContent = academicText("التقدم المسجّل: ","Recorded progress: ") + displayProgress(progress) + "%";
  bar.hidden = false;
}
function courseSearchKey(s) {
  return String(s || "").normalize("NFKC").toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g,"")
    .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").trim();
}
function applyCourseFilters() {
  const group = $("#studentCourseFilters"), container = $("#studentCourses");
  if (!group || !container) return;
  const cards = container.querySelectorAll("[data-study-state]");
  group.hidden = cards.length === 0;
  if (!cards.length) return;
  const words = courseSearchKey($("#studentCourseQuery").value).split(/\s+/).filter(Boolean);
  const wanted = $("#studentCourseState").value;
  let shown = 0;
  cards.forEach(card => {
    const visible = (wanted === "all" || card.dataset.studyState === wanted) && words.every(word => card.dataset.studySearch.includes(word));
    // Keep the original classroom node mounted. Close only hidden panels.
    if (!visible) { const lessons = card.querySelector(".nsc-classroom"); if (lessons?.open) lessons.open = false; }
    card.hidden = !visible;
    if (visible) shown++;
  });
  $("#studentCourseCount").textContent = shown
    ? academicText(`${shown} من ${cards.length} مساق`,`${shown} of ${cards.length} courses`)
    : academicText("ما في مساقات مطابقة. جرّب بحثًا أو حالة مختلفة.","No matching courses. Try another search or status.");
}

function renderCourses() {
  const container =
    $("#studentCourses");

  window.NABDClassroom?.clear();
  if (!container) return;


  if (!state.academicPath) {
    container.textContent = academicText("أكمل بيانات مسارك لعرض المساقات.", "Set up your study path to see your courses.");
    applyCourseFilters();
    return;
  }

  if (!state.enrollments.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>No courses found yet.</strong>
        <br>
        When your course enrollment is approved,
        it will appear here automatically.
      </div>
    `;

    applyCourseFilters();
    return;
  }


  container.innerHTML =
    state.enrollments
      .map(enrollment => {

        const course =
          findCourseForEnrollment(
            enrollment
          );

        const title =
          course?.title_en ||
          course?.title ||
          "NABD Academy Course";

        const description =
          course?.description_en ||
          course?.description ||
          "NABD Academy medical learning course.";

        const progress =
          enrollmentProgress(
            enrollment
          );

        const status =
          enrollmentStatus(
            enrollment
          );

        const courseSlug =
          course?.slug ||
          course?.id ||
          enrollment.course_id ||
          "";


        return `
          <article class="student-course-card" data-study-state="${studyStatus(enrollment)}" data-study-search="${escapeHTML(courseSearchKey([title,course?.title_ar,course?.title_en,course?.slug].filter(Boolean).join(" ")))}">
            <h3 dir="auto">${course?.title_ar && course.title_ar !== title
              ? `<span class="nw-ar" lang="ar">${escapeHTML(course.title_ar)}</span><span class="nw-en" lang="en">${escapeHTML(title)}</span>`
              : escapeHTML(title)}</h3>

            <p>
              ${escapeHTML(description)}
            </p>

            <div class="portal-progress">
              <span style="width:${progress}%"></span>
            </div>

            <div class="course-row">

              <span class="course-status">
                ${escapeHTML(status)}
              </span>

              <strong>
                ${displayProgress(progress)}%
              </strong>

            </div>

            ${
              courseSlug
                ? `
                  <a
                    class="certificate-link"
                    href="course.html?id=${encodeURIComponent(courseSlug)}"
                  >
                    Open course →
                  </a>
                `
                : ""
            }

          </article>
        `;

      })
      .join("");

  const owner = state.user;
  const request = dashboardRequest;
  window.NABDClassroom?.mount(container,state.enrollments,owner,()=>state.user === owner && dashboardRequest === request && !state.recoveryMode,window.nabdSupabase,state.courses);
  applyCourseFilters();
}


/* =========================================================
   RENDER CERTIFICATES
   ========================================================= */

function renderCertificates() {
  const container =
    $("#studentCertificates");

  if (!container) return;


  if (!state.certificates.length) {
    container.innerHTML = `
      <div class="empty-state">

        <strong>
          No certificates linked to this account yet.
        </strong>

        <br>

        Eligible certificates will appear here
        after they are linked to your student account.

      </div>
    `;

    return;
  }


  container.innerHTML =
    state.certificates
      .map(certificate => {

        const id =
          certificate.certificate_id ||
          "";

        const title =
          certificate.course_title ||
          "NABD Academy Certificate";

        const issueDate =
          certificate.issue_date ||
          "";

        const status =
          certificate.status ||
          "valid";


        return `
          <article class="student-certificate-card">

            <span class="course-status">
              ${escapeHTML(status)}
            </span>

            <h3>
              ${escapeHTML(title)}
            </h3>

            <p>
              Certificate ID:
              <strong>
                ${escapeHTML(id)}
              </strong>
            </p>

            ${
              issueDate
                ? `
                  <p>
                    Issue date:
                    ${escapeHTML(issueDate)}
                  </p>
                `
                : ""
            }

            <a
              class="certificate-link"
              href="index.html?certificate=${encodeURIComponent(id)}#verify"
            >
              Verify certificate →
            </a>

          </article>
        `;

      })
      .join("");
}


/* =========================================================
   RENDER CLAIMS
   ========================================================= */

function renderClaims() {
  const container =
    $("#studentClaims");

  if (!container) return;


  if (!state.claims.length) {
    container.innerHTML = "";
    return;
  }


  container.innerHTML =
    state.claims
      .map(claim => {

        const status =
          String(
            claim.status ||
            "pending"
          ).toLowerCase();


        let text =
          "Waiting for academy review.";

        if (status === "approved") {
          text =
            "Certificate claim approved.";
        }

        if (status === "rejected") {
          text =
            "Certificate claim rejected.";
        }


        return `
          <article class="student-claim-card">

            <span
              class="claim-status-pill ${escapeHTML(status)}"
            >
              ${escapeHTML(status)}
            </span>

            <h3>
              ${escapeHTML(
                claim.certificate_id
              )}
            </h3>

            <p>
              ${escapeHTML(text)}
            </p>

          </article>
        `;

      })
      .join("");
}


/* =========================================================
   CLAIM CERTIFICATE
   ========================================================= */

let activeClaim = null;

function resetClaimForm() {
  activeClaim = null;
  const input = $("#claimCertificateId");
  if (input) input.value = "";
  setStatus($("#claimCertificateStatus"), "");
  setButtonLoading($("#claimCertificateButton"), false, "", "Submit Claim");
}

async function handleCertificateClaim(event) {
  event.preventDefault();
  if (activeClaim) return;


  const input =
    $("#claimCertificateId");

  const button =
    $("#claimCertificateButton");

  const statusBox =
    $("#claimCertificateStatus");


  const certificateId =
    normalizeCertificateId(
      input?.value || ""
    );


  setStatus(
    statusBox,
    ""
  );


  if (!state.user) {
    setStatus(
      statusBox,
      "You must sign in first.",
      "error"
    );

    return;
  }


  if (!certificateId) {
    setStatus(
      statusBox,
      "Enter your Certificate ID.",
      "error"
    );

    return;
  }


  if (
    !certificateId.startsWith("NABD-")
  ) {
    setStatus(
      statusBox,
      "Enter a valid NABD Certificate ID.",
      "error"
    );

    return;
  }


  const owner = state.user;
  const request = {};
  activeClaim = request;
  const isCurrent = () => activeClaim === request && state.user?.id === owner.id;

  setButtonLoading(
    button,
    true,
    "Checking certificate…",
    "Submit Claim"
  );


  try {
    const { data, error } =
      await window.nabdSupabase.rpc(
        "verify_certificate",
        {
          input_certificate_id:
            certificateId
        }
      );


    if (!isCurrent()) return;
    if (error) {
      throw error;
    }


    if (
      !Array.isArray(data) ||
      !data.length
    ) {
      setStatus(
        statusBox,
        "Certificate ID was not found.",
        "error"
      );

      return;
    }


    const alreadyLinked =
      state.certificates.some(
        certificate =>
          normalizeCertificateId(
            certificate.certificate_id
          ) === certificateId
      );


    if (alreadyLinked) {
      setStatus(
        statusBox,
        "This certificate is already linked to your account.",
        "success"
      );

      return;
    }


    const existing =
      state.claims.find(
        claim =>
          normalizeCertificateId(
            claim.certificate_id
          ) === certificateId
      );


    if (existing) {
      setStatus(
        statusBox,
        `A claim already exists. Status: ${existing.status}.`,
        "error"
      );

      return;
    }


    setButtonLoading(
      button,
      true,
      "Submitting claim…",
      "Submit Claim"
    );


    const { error: insertError } =
      await window.nabdSupabase
        .from("certificate_claims")
        .insert([
          {
            student_id:
              owner.id,

            certificate_id:
              certificateId,

            status:
              "pending"
          }
        ]);


    if (!isCurrent()) return;
    if (insertError) {
      throw insertError;
    }


    if (input) {
      input.value = "";
    }


    setStatus(
      statusBox,
      "Certificate claim submitted successfully ✓",
      "success"
    );


    // The insert succeeded even if the following list refresh loses its connection.
    state.claims = [
      { certificate_id: certificateId, status: "pending" },
      ...state.claims.filter(claim => normalizeCertificateId(claim.certificate_id) !== certificateId)
    ];
    renderClaims();

    const claims = await loadClaims(owner, state.claims);
    if (!isCurrent() || claims === state.claims) return;
    state.claims = claims;


    renderClaims();


  } catch (error) {
    if (!isCurrent()) return;
    console.error(
      "Claim error:",
      error
    );

    setStatus(
      statusBox,
      error?.message ||
      "Could not submit claim.",
      "error"
    );

  } finally {
    if (activeClaim === request) {
      activeClaim = null;
      setButtonLoading(button, false, "", "Submit Claim");
    }
  }
}


/* =========================================================
   LOAD DASHBOARD
   ========================================================= */

let dashboardRequest = 0;

async function loadDashboard(user) {
  window.NABDClassroom?.clear();
  const request = ++dashboardRequest;
  const isCurrent = () => request === dashboardRequest && state.user === user && !state.recoveryMode;
  if (!user) {
    openSignIn();
    return;
  }


  if (state.user?.id !== user.id) {
    resetClaimForm();
    clearStudyDesk();
    $("#dashboardSection")?.classList.remove("active");
  }
  state.user = user;

  showLoader(true);

  try {
    let academicPath;
    try { academicPath = await window.NABDAcademicPath.get(window.nabdSupabase,user); } catch { academicPath = undefined; }
    if (!isCurrent()) return;
    const [
      profile,
      courses,
      enrollments,
      certificates,
      claims
    ] = await Promise.all([
      loadProfile(user),
      academicPath ? loadAllCourses() : [],
      academicPath ? loadEnrollments(user) : [],
      loadCertificates(user),
      loadClaims(user)
    ]);


    if (!isCurrent()) return;

    state.profile = profile;
    state.academicPath = academicPath;
    state.courses = courses;
    const allowed = new Set(courses.map(c => String(c.id)));
    state.enrollments = enrollments.filter(e => allowed.has(String(e.course_id)));
    renderAcademicPath(academicPath);
    state.certificates = certificates;
    state.claims = claims;


    renderStudentHeader();
    renderMetrics();
    renderCourses();
    renderStudyDesk();
    renderClaims();
    renderCertificates();


    showDashboard();


  } catch (error) {
    if (!isCurrent()) return;
    console.error(
      "Dashboard load error:",
      error
    );

    state.user = null;
    openSignIn();
    setStatus($("#signInStatus"), "The portal could not load your session. Please try again.", "error");

  } finally {
    if (isCurrent()) showLoader(false);
  }
}


/* =========================================================
   SIGN UP
   ========================================================= */

function confirmedSessionUser(data) {
  const sessionUser = data?.session?.user;
  if (!sessionUser?.id || sessionUser.id !== data?.user?.id) {
    throw new Error("Could not confirm your sign-in session. Please try again.");
  }
  return sessionUser;
}

async function handleSignUp(event) {
  event.preventDefault();


  const name =
    $("#signUpName")
      ?.value
      .trim() || "";


  const email =
    $("#signUpEmail")
      ?.value
      .trim()
      .toLowerCase() || "";


  const path = window.NABDAcademicPath?.validate($("#signUpMajor")?.value,$("#signUpYear")?.value);
  const passwordField = $("#signUpPassword");
  const confirmationField = $("#signUpPasswordConfirm");
  const password = passwordField?.value || "";
  const confirm = confirmationField?.value || "";

  const button =
    $("#signUpButton");

  const status =
    $("#signUpStatus");


  if (button?.disabled) return;
  setStatus(status, "");


  if (!name) {
    setStatus(
      status,
      "Enter your full name.",
      "error"
    );

    return;
  }


  if (!email) {
    setStatus(
      status,
      "Enter your email.",
      "error"
    );

    return;
  }


  if (!path) {
    setStatus(status, academicText("اختر التخصص والسنة الدراسية.", "Choose your specialty and academic year."), "error");
    return;
  }

  if (password.length < 6) {
    setStatus(
      status,
      "Password must be at least 6 characters.",
      "error"
    );

    return;
  }


  if (password !== confirm) {
    setStatus(
      status,
      "Passwords do not match.",
      "error"
    );

    return;
  }


  setButtonLoading(
    button,
    true,
    "Creating account…",
    "Create account"
  );


  try {
    if(!await window.NABDAcademicPath.isAvailable(window.nabdSupabase,path.major_code)){
      setStatus(status,academicText("هذا التخصص غير متاح للتسجيل حاليًا. حاول لاحقًا.","This specialty is not available for registration yet. Please try again later."),"error");
      return;
    }
    const { data, error } =
      await window.nabdSupabase
        .auth
        .signUp({
          email,
          password,

          options: {
            data: {
              full_name: name,
              name,
              nabd_major: path.major_code,
              nabd_academic_year: path.academic_year
            }
          }
        });


    if (error) {
      throw error;
    }


    if (!data?.user?.id) {
      throw new Error("Could not confirm the registration request. Check your inbox before trying again.");
    }

    const sessionUser = data.session ? confirmedSessionUser(data) : null;
    if (passwordField.value === password) passwordField.value = "";
    if (confirmationField.value === confirm) confirmationField.value = "";

    if (sessionUser) {
      await loadDashboard(sessionUser);

      return;
    }


    setStatus(
      status,
      "Check your inbox for a confirmation link if email verification is required.",
      "success"
    );


  } catch (error) {
    let message =
      error?.message ||
      "Could not create account.";


    if (/rate limit/i.test(message)) {
      message =
        "Too many email requests. Please try again later.";
    }


    setStatus(
      status,
      message,
      "error"
    );


  } finally {
    setButtonLoading(
      button,
      false,
      "Creating account…",
      "Create account"
    );
  }
}


/* =========================================================
   SIGN IN
   ========================================================= */

async function handleSignIn(event) {
  event.preventDefault();


  const email =
    $("#signInEmail")
      ?.value
      .trim()
      .toLowerCase() || "";


  const passwordField = $("#signInPassword");
  const password = passwordField?.value || "";


  const button =
    $("#signInButton");

  const status =
    $("#signInStatus");


  if (button?.disabled) return;

  setStatus(status, "");


  if (!email || !password) {
    setStatus(
      status,
      "Enter your email and password.",
      "error"
    );

    return;
  }


  setButtonLoading(
    button,
    true,
    "Signing in…",
    "Sign in"
  );


  try {
    const { data, error } =
      await window.nabdSupabase
        .auth
        .signInWithPassword({
          email,
          password
        });


    if (error) {
      throw error;
    }


    const sessionUser = confirmedSessionUser(data);


    if (passwordField.value === password) passwordField.value = "";

    await loadDashboard(sessionUser);


  } catch (error) {
    let message =
      error?.message ||
      "Could not sign in.";


    if (
      /invalid login credentials/i.test(
        message
      )
    ) {
      message =
        "Incorrect email or password.";
    }


    setStatus(
      status,
      message,
      "error"
    );


  } finally {
    setButtonLoading(
      button,
      false,
      "Signing in…",
      "Sign in"
    );
  }
}


/* =========================================================
   SEND RESET EMAIL
   ========================================================= */

async function handleForgotPassword(event) {
  event.preventDefault();


  const email =
    $("#forgotPasswordEmail")
      ?.value
      .trim()
      .toLowerCase() || "";


  const button =
    $("#sendResetButton");

  const status =
    $("#forgotPasswordStatus");


  if (button?.disabled) return;
  setStatus(status, "");


  if (!email) {
    setStatus(
      status,
      "Enter your email address.",
      "error"
    );

    return;
  }


  setButtonLoading(
    button,
    true,
    "Sending…",
    "Send reset link"
  );


  try {
    const redirectTo =
      `${window.location.origin}${window.location.pathname}`;


    const { error } =
      await window.nabdSupabase
        .auth
        .resetPasswordForEmail(
          email,
          {
            redirectTo
          }
        );


    if (error) {
      throw error;
    }


    setStatus(
      status,
      "If your account is eligible, check your email for a reset link.",
      "success"
    );


  } catch (error) {
    const limited = error?.status === 429 ||
      /rate.limit/i.test(error?.code || "") ||
      /rate limit/i.test(error?.message || "");
    const message = limited
      ? "Too many requests. Wait before requesting another link."
      : "Could not confirm the request. Check your inbox and connection before trying again.";

    setStatus(
      status,
      message,
      "error"
    );


  } finally {
    setButtonLoading(
      button,
      false,
      "Sending…",
      "Send reset link"
    );
  }
}


/* =========================================================
   UPDATE PASSWORD
   ========================================================= */

async function handleNewPassword(event) {
  event.preventDefault();


  const password =
    $("#newPassword")
      ?.value || "";


  const confirm =
    $("#confirmNewPassword")
      ?.value || "";


  const button =
    $("#updatePasswordButton");

  const status =
    $("#resetPasswordStatus");


  setStatus(status, "");


  if (password.length < 6) {
    setStatus(
      status,
      "Password must be at least 6 characters.",
      "error"
    );

    return;
  }


  if (password !== confirm) {
    setStatus(
      status,
      "Passwords do not match.",
      "error"
    );

    return;
  }


  setButtonLoading(
    button,
    true,
    "Updating password…",
    "Update password"
  );


  try {
    const { data, error } =
      await window.nabdSupabase
        .auth
        .updateUser({
          password
        });


    if (error) {
      throw error;
    }


    setStatus(
      status,
      "Password updated successfully ✓",
      "success"
    );


    state.recoveryMode = false;


    setTimeout(
      async () => {
        if (data?.user) {
          await loadDashboard(
            data.user
          );
        } else {
          openSignIn();
        }
      },
      800
    );


  } catch (error) {
    setStatus(
      status,
      error?.message ||
      "Could not update password.",
      "error"
    );


  } finally {
    setButtonLoading(
      button,
      false,
      "Updating password…",
      "Update password"
    );
  }
}


/* =========================================================
   LOGOUT
   ========================================================= */

async function handleLogout() {
  window.NABDClassroom?.clear();
  if (!window.nabdSupabase) {
    return;
  }


  try {
    await window.nabdSupabase
      .auth
      .signOut();

  } catch (error) {
    console.error(error);
  }


  resetClaimForm();
  state.user = null;
  state.profile = null;
  state.courses = [];
  state.enrollments = [];
  state.certificates = [];
  state.claims = [];


  openSignIn();
}


/* =========================================================
   PASSWORD VISIBILITY
   ========================================================= */

function setupPasswordButtons() {
  document
    .querySelectorAll(
      "[data-password-target]"
    )
    .forEach(button => {

      button.addEventListener(
        "click",
        () => {

          const input =
            document.getElementById(
              button.dataset.passwordTarget
            );


          if (!input) return;


          const showing =
            input.type === "text";


          input.type =
            showing
              ? "password"
              : "text";


          button.textContent =
            showing
              ? "Show"
              : "Hide";
        }
      );

    });
}


/* =========================================================
   RECOVERY URL
   ========================================================= */

function detectRecoveryURL() {
  const { search, hash } = window.location;
  if (!search && !hash) return false;
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams((hash || "").slice(1));
  if (query.get("type") !== "recovery" && fragment.get("type") !== "recovery") {
    return false;
  }

  openResetPassword();
  return true;
}


/* =========================================================
   AUTH EVENTS
   ========================================================= */

function listenForAuthChanges() {
  if (!window.nabdSupabase) {
    return;
  }


  window.nabdSupabase
    .auth
    .onAuthStateChange(
      async (event, session) => {

        console.log(
          "NABD auth event:",
          event
        );


        if (
          event ===
          "PASSWORD_RECOVERY"
        ) {
          resetClaimForm();
          state.recoveryMode = true;

          openResetPassword();

          return;
        }


        if (
          event ===
          "SIGNED_OUT"
        ) {
          window.NABDClassroom?.clear();
          resetClaimForm();
          state.user = null;
          if (!state.recoveryMode) {
            openSignIn();
          }

          return;
        }


        if (
          event ===
          "SIGNED_IN" &&
          session?.user &&
          !state.recoveryMode
        ) {
          if (
            state.user?.id !==
            session.user.id
          ) {
            await loadDashboard(
              session.user
            );
          }
        }

      }
    );
}


/* =========================================================
   SESSION CHECK
   ========================================================= */

async function checkSession() {
  if (!window.nabdSupabase) {
    throw new Error(
      "Supabase client is not available."
    );
  }


  const { data, error } =
    await window.nabdSupabase
      .auth
      .getSession();


  if (error) {
    throw error;
  }


  const user =
    data?.session?.user;


  if (
    user &&
    !state.recoveryMode
  ) {
    await loadDashboard(user);

    return;
  }


  if (!state.recoveryMode) {
    const requestedView = window.location.hash;
    if (requestedView === "#signUpTab") openSignUp();
    else if (requestedView === "#forgotPasswordButton") openForgotPassword();
    else openSignIn();
  }
}


/* =========================================================
   FAILSAFE
   Prevent endless "Checking your account..."
   ========================================================= */

function startLoaderFailsafe() {
  setTimeout(() => {
    const loader =
      $("#portalLoader");

    if (
      loader &&
      loader.classList.contains(
        "active"
      )
    ) {
      console.warn(
        "NABD portal loader timeout."
      );

      showLoader(false);

      if (!state.user) {
        openSignIn();
      }
    }
  }, 8000);
}


/* =========================================================
   START PORTAL
   ========================================================= */

document.addEventListener(
  "DOMContentLoaded",
  async () => {

    startLoaderFailsafe();
    window.NABDAcademicPath?.refreshOptions(window.nabdSupabase);


    $("#signInTab")
      ?.addEventListener(
        "click",
        openSignIn
      );


    $("#signUpTab")
      ?.addEventListener(
        "click",
        openSignUp
      );


    $("#forgotPasswordButton")
      ?.addEventListener(
        "click",
        openForgotPassword
      );


    $("#backToSignInButton")
      ?.addEventListener(
        "click",
        openSignIn
      );


    $("#signInForm")
      ?.addEventListener(
        "submit",
        handleSignIn
      );


    $("#academicSetupForm")?.addEventListener("submit", saveExistingAcademicPath);
    $("#academicSetupRetry")?.addEventListener("click", () => state.user && loadDashboard(state.user));
    $("#studentCourseQuery")?.addEventListener("input",applyCourseFilters);
    $("#studentCourseState")?.addEventListener("change",applyCourseFilters);

    $("#signUpForm")
      ?.addEventListener(
        "submit",
        handleSignUp
      );


    $("#forgotPasswordForm")
      ?.addEventListener(
        "submit",
        handleForgotPassword
      );


    $("#resetPasswordForm")
      ?.addEventListener(
        "submit",
        handleNewPassword
      );


    $("#claimCertificateForm")
      ?.addEventListener(
        "submit",
        handleCertificateClaim
      );


    $("#logoutButton")
      ?.addEventListener(
        "click",
        handleLogout
      );


    $("#claimCertificateId")
      ?.addEventListener(
        "input",
        event => {
          event.target.value =
            normalizeCertificateId(
              event.target.value
            );
        }
      );


    setupPasswordButtons();


    try {
      if (!window.nabdSupabase) {
        throw new Error(
          "Supabase connection could not be loaded."
        );
      }


      listenForAuthChanges();


      const recovery =
        detectRecoveryURL();


      if (!recovery) {
        await checkSession();
      }


    } catch (error) {
      console.error(
        "Portal startup error:",
        error
      );


      showLoader(false);

      openSignIn();


      setStatus(
        $("#signInStatus"),
        "The portal could not load your session. Please try again.",
        "error"
      );
    }
  }
);
