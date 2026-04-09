import { useEffect, useState } from "react";
import "./App.css";

type DashboardRole = "ADMIN" | "TEACHER" | "STUDENT";

type DashboardMetric = {
  label: string;
  value: string;
  detail?: string;
};

type DashboardCard = {
  title: string;
  value: string;
  description?: string;
};

type DashboardListItem = {
  title: string;
  detail: string;
  meta?: string;
};

type DashboardData = {
  role: DashboardRole;
  title: string;
  subtitle: string;
  metrics: DashboardMetric[];
  spotlight: DashboardCard[];
  listTitle: string;
  listItems: DashboardListItem[];
  announcementTitle: string;
  announcements: DashboardListItem[];
  footerNote: string;
};

type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  role: DashboardRole;
  phone?: string | null;
  address?: string | null;
  preferredLanguage?: string | null;
};

type CourseRecord = {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  semester: string;
  academicYear: string;
  teacher?: {
    user?: {
      fullName: string;
      email: string;
    } | null;
  } | null;
};

type EnrollmentRecord = {
  id: string;
  enrolledAt: string;
  course: CourseRecord;
};

type GradeRecord = {
  id: string;
  assessmentTitle: string;
  courseTitle: string;
  type: "ASSIGNMENT" | "EXAM" | "QUIZ";
  marks: number;
  totalMarks: number;
  percent: number;
  finalGrade: string;
  feedback?: string | null;
  updatedAt: string;
};

type AssessmentRecord = {
  id: string;
  type: "ASSIGNMENT" | "EXAM" | "QUIZ";
  title: string;
  totalMarks: number;
  dueDate?: string | null;
  course: {
    id: string;
    code: string;
    title: string;
  };
};

type TeacherOption = {
  id: string;
  department?: string | null;
  user: {
    fullName: string;
    email: string;
  };
};

type StudentOption = {
  id: string;
  studentId: string;
  gradeLevel: string;
  section: string;
  user: {
    fullName: string;
    email: string;
  };
};

type RegisteredCoursePayload = {
  enrollment: EnrollmentRecord;
};

type AuthResponse = {
  token: string;
  user: AuthUser;
};

type DashboardResponse = {
  dashboard: DashboardData;
};

type MeResponse = {
  user: AuthUser;
};

type CoursesResponse = {
  courses: CourseRecord[];
};

type EnrollmentsResponse = {
  enrollments: EnrollmentRecord[];
};

type GradesResponse = {
  grades: GradeRecord[];
  gpa: number | null;
  student: {
    studentId: string;
    gradeLevel: string;
    section: string;
  };
};

type AssessmentsResponse = {
  assessments: AssessmentRecord[];
};

type TeachersResponse = {
  teachers: TeacherOption[];
};

type StudentsResponse = {
  students: StudentOption[];
};

type StudentProfileResponse = {
  student: {
    id: string;
    studentId: string;
    gradeLevel: string;
    section: string;
    user: {
      fullName: string;
      email: string;
      phone?: string | null;
      address?: string | null;
      preferredLanguage?: string | null;
    };
  };
};

type ApiStatus = "checking" | "online" | "offline";

type AuthMode = "login" | "register";

type AuthFormState = {
  fullName: string;
  email: string;
  password: string;
  role: DashboardRole;
};

type CourseFormState = {
  code: string;
  title: string;
  description: string;
  semester: string;
  academicYear: string;
  teacherId: string;
};

type AssessmentFormState = {
  courseId: string;
  type: "ASSIGNMENT" | "EXAM" | "QUIZ";
  title: string;
  totalMarks: string;
  dueDate: string;
};

type GradeFormState = {
  assessmentId: string;
  studentId: string;
  marks: string;
  feedback: string;
};

const apiBase = "http://localhost:5000/api";
const logoSrc = "/images/hayrenzi.jpg";

const roleTabs: Array<{ role: DashboardRole; label: string; hint: string }> = [
  { role: "ADMIN", label: "Admin", hint: "system control" },
  { role: "TEACHER", label: "Teacher", hint: "teaching flow" },
  { role: "STUDENT", label: "Student", hint: "personal view" },
];

const fallbackDashboards: Record<DashboardRole, DashboardData> = {
  ADMIN: {
    role: "ADMIN",
    title: "Admin Dashboard",
    subtitle: "System overview, approvals, and school-wide oversight.",
    metrics: [
      { label: "Students", value: "0", detail: "registered learners" },
      { label: "Teachers", value: "0", detail: "active instructors" },
      { label: "Courses", value: "0", detail: "available offerings" },
      { label: "Applications", value: "0", detail: "intake queue" },
    ],
    spotlight: [
      { title: "Pending applications", value: "0", description: "Self-sponsored intake queue" },
      { title: "School departments", value: "0", description: "Tracked from teacher profiles" },
      { title: "Announcements", value: "0", description: "Latest communications" },
    ],
    listTitle: "Department summary",
    listItems: [
      {
        title: "No data yet",
        detail: "Connect the database and add users to populate this view.",
      },
    ],
    announcementTitle: "Latest announcements",
    announcements: [
      {
        title: "No announcements yet",
        detail: "Create announcements to populate the admin feed.",
        meta: "System",
      },
    ],
    footerNote: "Admin controls will later connect to approvals, reports, and system-wide analytics.",
  },
  TEACHER: {
    role: "TEACHER",
    title: "Teacher Dashboard",
    subtitle: "Assigned courses, learner progress, and teaching workload.",
    metrics: [
      { label: "Assigned courses", value: "0", detail: "current load" },
      { label: "Assessments", value: "0", detail: "active items" },
      { label: "Students", value: "0", detail: "across courses" },
      { label: "Announcements", value: "0", detail: "recent school updates" },
    ],
    spotlight: [
      { title: "Course load", value: "0", description: "No courses assigned yet" },
      { title: "Assessment queue", value: "0", description: "No current assessments" },
      { title: "Student performance", value: "—", description: "Will appear once grades are entered" },
    ],
    listTitle: "Course overview",
    listItems: [
      {
        title: "No assigned courses yet",
        detail: "Assign courses to unlock grading and assessment dashboards.",
      },
    ],
    announcementTitle: "Recent announcements",
    announcements: [
      {
        title: "No announcements yet",
        detail: "School announcements will appear here.",
        meta: "System",
      },
    ],
    footerNote: "Teacher dashboards will later connect to grade entry, resource uploads, and student analytics.",
  },
  STUDENT: {
    role: "STUDENT",
    title: "Student Dashboard",
    subtitle: "Personal profile, enrollments, grades, and school updates.",
    metrics: [
      { label: "Registered courses", value: "0", detail: "active enrollments" },
      { label: "Total marks", value: "0/0", detail: "earned vs possible" },
      { label: "Average", value: "—", detail: "across assessments" },
      { label: "Announcements", value: "0", detail: "latest school updates" },
    ],
    spotlight: [
      { title: "Student profile", value: "Not found", description: "Create a student record to unlock this view" },
      { title: "Course enrollments", value: "0", description: "No active student profile" },
      { title: "Grade summary", value: "—", description: "No data available yet" },
    ],
    listTitle: "Transcript summary",
    listItems: [
      {
        title: "No transcript entries yet",
        detail: "Grades will appear here once teachers enter assessments.",
      },
    ],
    announcementTitle: "Recent announcements",
    announcements: [
      {
        title: "No announcements yet",
        detail: "School announcements will appear here.",
        meta: "System",
      },
    ],
    footerNote: "Student dashboards will later connect to transcripts, borrowing history, and meal feedback.",
  },
};

const initialAuthForm: AuthFormState = {
  fullName: "",
  email: "",
  password: "",
  role: "STUDENT",
};

const initialCourseForm: CourseFormState = {
  code: "",
  title: "",
  description: "",
  semester: "",
  academicYear: "",
  teacherId: "",
};

const initialAssessmentForm: AssessmentFormState = {
  courseId: "",
  type: "ASSIGNMENT",
  title: "",
  totalMarks: "100",
  dueDate: "",
};

const initialGradeForm: GradeFormState = {
  assessmentId: "",
  studentId: "",
  marks: "",
  feedback: "",
};

function App() {
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authForm, setAuthForm] = useState<AuthFormState>(initialAuthForm);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("hayrenzi_token"));
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [teacherOptions, setTeacherOptions] = useState<TeacherOption[]>([]);
  const [studentOptions, setStudentOptions] = useState<StudentOption[]>([]);
  const [studentProfile, setStudentProfile] = useState<StudentProfileResponse["student"] | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [courseForm, setCourseForm] = useState<CourseFormState>(initialCourseForm);
  const [assessmentForm, setAssessmentForm] = useState<AssessmentFormState>(initialAssessmentForm);
  const [gradeForm, setGradeForm] = useState<GradeFormState>(initialGradeForm);
  const [courseMessage, setCourseMessage] = useState("");
  const [assessmentMessage, setAssessmentMessage] = useState("");
  const [gradeMessage, setGradeMessage] = useState("");

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await fetch(`${apiBase}/health`);
        setApiStatus(response.ok ? "online" : "offline");
      } catch {
        setApiStatus("offline");
      }
    };

    void checkBackend();
  }, []);

  useEffect(() => {
    if (token) {
      void bootstrapSession(token);
    }
  }, [token]);

  async function apiFetch(path: string, options: RequestInit = {}, authRequired = true): Promise<Response> {
    const headers = new Headers(options.headers ?? {});

    if (authRequired && token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    if (!headers.has("Content-Type") && options.body) {
      headers.set("Content-Type", "application/json");
    }

    return fetch(`${apiBase}${path}`, {
      ...options,
      headers,
    });
  }

  async function bootstrapSession(sessionToken: string): Promise<void> {
    setDashboardLoading(true);
    setAuthError("");

    try {
      const userResponse = await fetch(`${apiBase}/auth/me`, {
        headers: {
          Authorization: `Bearer ${sessionToken}`,
        },
      });

      if (!userResponse.ok) {
        throw new Error("Session expired");
      }

      const userPayload = (await userResponse.json()) as MeResponse;
      setCurrentUser(userPayload.user);

      const dashboardResponse = await fetch(`${apiBase}/dashboard/me`, {
        headers: {
          Authorization: `Bearer ${sessionToken}`,
        },
      });

      if (dashboardResponse.ok) {
        const dashboardPayload = (await dashboardResponse.json()) as DashboardResponse;
        setDashboard(dashboardPayload.dashboard);
      } else {
        setDashboard(fallbackDashboards[userPayload.user.role]);
      }

      const coursesResponse = await fetch(`${apiBase}/courses`, {
        headers: {
          Authorization: `Bearer ${sessionToken}`,
        },
      });

      if (coursesResponse.ok) {
        const coursesPayload = (await coursesResponse.json()) as CoursesResponse;
        setCourses(coursesPayload.courses);
      }

      if (userPayload.user.role === "ADMIN") {
        await loadTeacherOptions(sessionToken);
      }

      if (userPayload.user.role === "TEACHER") {
        await loadStudentOptions(sessionToken);
      }

      if (userPayload.user.role === "STUDENT") {
        await loadStudentProfile(sessionToken);
        await loadStudentData(sessionToken);
      }

      if (userPayload.user.role === "TEACHER") {
        await loadTeacherData(sessionToken);
      }
    } catch {
      handleLogout(false);
      setAuthError("Your session could not be restored. Please sign in again.");
    } finally {
      setDashboardLoading(false);
    }
  }

  async function loadStudentData(sessionToken: string): Promise<void> {
    const [enrollmentResponse, gradeResponse] = await Promise.all([
      fetch(`${apiBase}/courses/me/enrollments`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      }),
      fetch(`${apiBase}/grades/me`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      }),
    ]);

    if (enrollmentResponse.ok) {
      const payload = (await enrollmentResponse.json()) as EnrollmentsResponse;
      setEnrollments(payload.enrollments);
    } else {
      setEnrollments([]);
    }

    if (gradeResponse.ok) {
      const payload = (await gradeResponse.json()) as GradesResponse;
      setGrades(payload.grades);
    } else {
      setGrades([]);
    }
  }

  async function loadTeacherData(sessionToken: string): Promise<void> {
    const assessmentResponse = await fetch(`${apiBase}/grades/assessments`, {
      headers: { Authorization: `Bearer ${sessionToken}` },
    });

    if (assessmentResponse.ok) {
      const payload = (await assessmentResponse.json()) as AssessmentsResponse;
      setAssessments(payload.assessments);
    } else {
      setAssessments([]);
    }
  }

  async function loadTeacherOptions(sessionToken: string): Promise<void> {
    const response = await fetch(`${apiBase}/teachers/select`, {
      headers: { Authorization: `Bearer ${sessionToken}` },
    });

    if (response.ok) {
      const payload = (await response.json()) as TeachersResponse;
      setTeacherOptions(payload.teachers);
    } else {
      setTeacherOptions([]);
    }
  }

  async function loadStudentOptions(sessionToken: string): Promise<void> {
    const response = await fetch(`${apiBase}/students/select`, {
      headers: { Authorization: `Bearer ${sessionToken}` },
    });

    if (response.ok) {
      const payload = (await response.json()) as StudentsResponse;
      setStudentOptions(payload.students);
    } else {
      setStudentOptions([]);
    }
  }

  async function loadStudentProfile(sessionToken: string): Promise<void> {
    const response = await fetch(`${apiBase}/students/me`, {
      headers: { Authorization: `Bearer ${sessionToken}` },
    });

    if (response.ok) {
      const payload = (await response.json()) as StudentProfileResponse;
      setStudentProfile(payload.student);
    } else {
      setStudentProfile(null);
    }
  }

  async function handleAuthSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setAuthLoading(true);
    setAuthError("");

    try {
      let response: Response;

      if (authMode === "register") {
        response = await apiFetch(
          "/auth/register",
          {
            method: "POST",
            body: JSON.stringify(authForm),
          },
          false,
        );

        if (!response.ok) {
          const errorPayload = (await response.json().catch(() => null)) as { message?: string } | null;
          throw new Error(errorPayload?.message ?? "Registration failed");
        }
      }

      response = await apiFetch(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email: authForm.email,
            password: authForm.password,
          }),
        },
        false,
      );

      if (!response.ok) {
        const errorPayload = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errorPayload?.message ?? "Login failed");
      }

      const payload = (await response.json()) as AuthResponse;
      localStorage.setItem("hayrenzi_token", payload.token);
      setToken(payload.token);
      setCurrentUser(payload.user);
      setDashboard(fallbackDashboards[payload.user.role]);
      setAuthForm(initialAuthForm);
      setAuthMode("login");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  }

  async function registerCourse(courseId: string): Promise<void> {
    if (!token) return;

    try {
      const response = await apiFetch(`/courses/${courseId}/register`, { method: "POST" });
      if (!response.ok) {
        const errorPayload = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errorPayload?.message ?? "Registration failed");
      }

      const payload = (await response.json()) as RegisteredCoursePayload;
      setEnrollments((current) => [payload.enrollment, ...current]);
      setCourseMessage("Course registered successfully.");
      await refreshDashboard();
    } catch (error) {
      setCourseMessage(error instanceof Error ? error.message : "Registration failed");
    }
  }

  async function dropCourse(courseId: string): Promise<void> {
    if (!token) return;

    try {
      const response = await apiFetch(`/courses/${courseId}/drop`, { method: "POST" });
      if (!response.ok && response.status !== 204) {
        const errorPayload = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errorPayload?.message ?? "Drop failed");
      }

      setEnrollments((current) => current.filter((item) => item.course.id !== courseId));
      setCourseMessage("Course dropped successfully.");
      await refreshDashboard();
    } catch (error) {
      setCourseMessage(error instanceof Error ? error.message : "Drop failed");
    }
  }

  async function createCourse(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!token) return;

    try {
      const response = await apiFetch("/courses", {
        method: "POST",
        body: JSON.stringify({
          ...courseForm,
          teacherId: courseForm.teacherId || undefined,
        }),
      });

      if (!response.ok) {
        const errorPayload = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errorPayload?.message ?? "Course creation failed");
      }

      setCourseForm(initialCourseForm);
      setCourseMessage("Course created successfully.");
      await refreshCourses();
      await refreshDashboard();
    } catch (error) {
      setCourseMessage(error instanceof Error ? error.message : "Course creation failed");
    }
  }

  async function createAssessment(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!token) return;

    try {
      const response = await apiFetch("/grades/assessments", {
        method: "POST",
        body: JSON.stringify({
          courseId: assessmentForm.courseId,
          type: assessmentForm.type,
          title: assessmentForm.title,
          totalMarks: Number(assessmentForm.totalMarks),
          dueDate: assessmentForm.dueDate ? new Date(assessmentForm.dueDate).toISOString() : undefined,
        }),
      });

      if (!response.ok) {
        const errorPayload = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errorPayload?.message ?? "Assessment creation failed");
      }

      setAssessmentForm(initialAssessmentForm);
      setAssessmentMessage("Assessment created successfully.");
      await refreshTeacherAssessments();
      await refreshDashboard();
    } catch (error) {
      setAssessmentMessage(error instanceof Error ? error.message : "Assessment creation failed");
    }
  }

  async function saveGrade(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!token) return;

    try {
      const response = await apiFetch(`/grades/assessments/${gradeForm.assessmentId}/grades`, {
        method: "POST",
        body: JSON.stringify({
          studentId: gradeForm.studentId,
          marks: Number(gradeForm.marks),
          feedback: gradeForm.feedback || undefined,
        }),
      });

      if (!response.ok) {
        const errorPayload = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errorPayload?.message ?? "Grade save failed");
      }

      setGradeForm(initialGradeForm);
      setGradeMessage("Grade saved successfully.");
      if (currentUser?.role === "STUDENT") {
        await loadStudentData(token);
      }
      await refreshDashboard();
    } catch (error) {
      setGradeMessage(error instanceof Error ? error.message : "Grade save failed");
    }
  }

  async function refreshCourses(): Promise<void> {
    if (!token) return;
    const response = await apiFetch("/courses");
    if (response.ok) {
      const payload = (await response.json()) as CoursesResponse;
      setCourses(payload.courses);
    }
  }

  async function refreshTeacherAssessments(): Promise<void> {
    if (!token) return;
    const response = await apiFetch("/grades/assessments");
    if (response.ok) {
      const payload = (await response.json()) as AssessmentsResponse;
      setAssessments(payload.assessments);
    }
  }

  async function refreshDashboard(): Promise<void> {
    if (!token || !currentUser) return;
    const response = await apiFetch("/dashboard/me");
    if (response.ok) {
      const payload = (await response.json()) as DashboardResponse;
      setDashboard(payload.dashboard);
    } else {
      setDashboard(fallbackDashboards[currentUser.role]);
    }
  }

  function handleLogout(clearStorage = true): void {
    if (clearStorage) {
      localStorage.removeItem("hayrenzi_token");
    }
    setToken(null);
    setCurrentUser(null);
    setDashboard(null);
    setCourses([]);
    setTeacherOptions([]);
    setStudentOptions([]);
    setStudentProfile(null);
    setEnrollments([]);
    setGrades([]);
    setAssessments([]);
    setCourseMessage("");
    setAssessmentMessage("");
    setGradeMessage("");
  }

  const connectionLabel = apiStatus === "checking" ? "Checking API" : apiStatus === "online" ? "Live API" : "Offline";
  const totalEarnedMarks = grades.reduce((sum, grade) => sum + grade.marks, 0);
  const totalPossibleMarks = grades.reduce((sum, grade) => sum + grade.totalMarks, 0);
  const transcriptAverage = grades.length
    ? Math.round((grades.reduce((sum, grade) => sum + grade.percent, 0) / grades.length) * 10) / 10
    : null;
  const activeRole = currentUser?.role ?? "STUDENT";
  const activeDashboard = dashboard ?? currentUser ? dashboard ?? fallbackDashboards[currentUser?.role ?? "STUDENT"] : null;
  const portalSections =
    activeRole === "STUDENT"
      ? ["Registration", "Grade & Results", "My Profile", "Change Password"]
      : activeRole === "TEACHER"
        ? ["Courses", "Assessments", "Grade & Results", "User Guide"]
        : ["Admission", "Programs", "Calendar", "User Guide"];

  const quickLinks =
    activeRole === "STUDENT"
      ? ["Basic Information", "My Schedule", "My Profile", "Bank Account"]
      : activeRole === "TEACHER"
        ? ["My Courses", "Mark Entry", "Student List", "Announcements"]
        : ["Students", "Teachers", "Applications", "Announcements"];

  const portalNavItems = [
    { label: "Home", href: "#home" },
    { label: "Announcement", href: "#announcement" },
    { label: "Admission", href: "#admission" },
    { label: "Exams", href: "#exams" },
    { label: "Freshman", href: "#freshman" },
    { label: "Programs", href: "#programs" },
    { label: "Calendar", href: "#calendar" },
  ];

  const portalAnchorTargets = portalSections.map((item, index) => ({
    label: item,
    href:
      activeRole === "STUDENT"
        ? ["#registration", "#grades", "#profile", "#security"][index] ?? "#home"
        : activeRole === "TEACHER"
          ? ["#courses", "#assessments", "#grade-entry", "#guide"][index] ?? "#home"
          : ["#admission", "#programs", "#calendar", "#guide"][index] ?? "#home",
  }));

  const quickAnchorTargets = quickLinks.map((item, index) => ({
    label: item,
    href:
      activeRole === "STUDENT"
        ? ["#profile", "#calendar", "#profile", "#security"][index] ?? "#home"
        : activeRole === "TEACHER"
          ? ["#courses", "#grade-entry", "#students", "#announcement"][index] ?? "#home"
          : ["#students", "#teachers", "#admission", "#announcement"][index] ?? "#home",
  }));

  return currentUser ? (
    <main className="portalPage" data-role={currentUser.role}>
      <header className="portalHeader">
        <div className="portalBrand">
          <img className="brandLogo" src={logoSrc} alt="Hayrenzi logo" />
          <div>
            <strong>Hayrenzi</strong>
            <span>Smart School System</span>
          </div>
        </div>

        <nav className="portalTopNav" aria-label="Primary">
          {portalNavItems.map((item) => (
            <a key={item.label} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="portalSession">
          <span className={`statusBadge ${apiStatus}`}>{connectionLabel}</span>
          <button type="button" className="secondaryButton" onClick={() => handleLogout()}>
            Logout
          </button>
        </div>
      </header>

      {dashboardLoading ? <p className="loadingBanner">Loading dashboard data...</p> : null}

      <div className="portalLayout">
        <aside className="portalSidebar">
          <section className="sidebarCard">
            <h2>Navigation</h2>
            <div className="sidebarLinks">
              {portalAnchorTargets.map((item, index) => (
                <a key={item.label} href={item.href} className={index === 0 ? "sidebarLink active" : "sidebarLink"}>
                  <span>{item.label}</span>
                </a>
              ))}
            </div>
          </section>

          <section className="sidebarCard">
            <h2>Quick Links</h2>
            <div className="sidebarLinks">
              {quickAnchorTargets.map((item) => (
                <a key={item.label} href={item.href} className="sidebarLink">
                  <span>{item.label}</span>
                </a>
              ))}
            </div>
          </section>
        </aside>

        <section className="portalMain" id="home">
          <article className="profilePanel panel" id="profile">
            <div className="panelHeader">
              <h2>My Profile</h2>
              <span>{currentUser.role}</span>
            </div>
            <div className="profileGrid">
              <div className="profileDetails">
                <div className="profileRow">
                  <strong>Full Name</strong>
                  <span>{currentUser.fullName}</span>
                </div>
                <div className="profileRow">
                  <strong>Email</strong>
                  <span>{currentUser.email}</span>
                </div>
                <div className="profileRow">
                  <strong>Role</strong>
                  <span>{currentUser.role}</span>
                </div>
                <div className="profileRow">
                  <strong>Language</strong>
                  <span>{currentUser.preferredLanguage ?? "ENGLISH"}</span>
                </div>
                {currentUser.role === "STUDENT" ? (
                  <>
                    <div className="profileRow">
                      <strong>Student ID</strong>
                      <span>{studentProfile?.studentId ?? "Pending profile"}</span>
                    </div>
                    <div className="profileRow">
                      <strong>Grade level</strong>
                      <span>{studentProfile?.gradeLevel ?? "—"}</span>
                    </div>
                    <div className="profileRow">
                      <strong>Section</strong>
                      <span>{studentProfile?.section ?? "—"}</span>
                    </div>
                  </>
                ) : null}
                <div className="profileRow">
                  <strong>Status</strong>
                  <span>Active session</span>
                </div>
              </div>

              <div className="profileAvatarCard">
                <div className="profileAvatar">{currentUser.fullName.charAt(0).toUpperCase()}</div>
                <div className="profileAvatarMeta">
                  <span>Signed in</span>
                  <strong>{currentUser.fullName}</strong>
                  <small>{activeDashboard?.title ?? "Dashboard"}</small>
                </div>
              </div>
            </div>
          </article>

          <section className="portalMetrics" aria-label="Key metrics">
            {(activeDashboard?.metrics ?? []).map((metric) => (
              <article key={metric.label} className="metricCard">
                <p>{metric.label}</p>
                <strong>{metric.value}</strong>
                {metric.detail ? <span>{metric.detail}</span> : null}
              </article>
            ))}
          </section>

          <section className="portalCards">
            <article className="panel">
              <div className="panelHeader">
                <h2>Spotlight</h2>
                <span>Top signals</span>
              </div>
              <div className="stackedCards">
                {(activeDashboard?.spotlight ?? []).map((item) => (
                  <div key={item.title} className="stackCard">
                    <div>
                      <p>{item.title}</p>
                      {item.description ? <small>{item.description}</small> : null}
                    </div>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
            </article>

            <article className="panel">
              <div className="panelHeader">
                <h2 id="announcement">{activeDashboard?.announcementTitle ?? "Announcements"}</h2>
                <span>Broadcast</span>
              </div>
              <div className="announcementList">
                {(activeDashboard?.announcements ?? []).map((announcement) => (
                  <article key={`${announcement.title}-${announcement.detail}`} className="announcementCard">
                    <strong>{announcement.title}</strong>
                    <p>{announcement.detail}</p>
                    {announcement.meta ? <small>{announcement.meta}</small> : null}
                  </article>
                ))}
              </div>
            </article>

            <article className="panel">
              <div className="panelHeader">
                <h2>{activeDashboard?.listTitle ?? "Items"}</h2>
                <span>Role specific</span>
              </div>
              <ul className="itemList">
                {(activeDashboard?.listItems ?? []).map((item) => (
                  <li key={`${item.title}-${item.detail}`}>
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.detail}</p>
                    </div>
                    {item.meta ? <small>{item.meta}</small> : null}
                  </li>
                ))}
              </ul>
            </article>

            <article className="panel notePanel">
              <div className="panelHeader">
                <h2>Implementation note</h2>
                <span>Live API</span>
              </div>
              <p>{activeDashboard?.footerNote ?? "Authenticated dashboard data is loading from the backend."}</p>
              <p className="apiHint">
                The live dashboard endpoint is <code>/api/dashboard/me</code>. Course registration uses
                <code>/api/courses/:id/register</code>, and grades are managed through
                <code>/api/grades</code>.
              </p>
            </article>
          </section>

          {currentUser.role === "STUDENT" ? (
            <section className="roleSection">
              <article className="panel sectionPanel" id="registration">
                <div className="panelHeader">
                  <h2>Course Registration</h2>
                  <span>{enrollments.length} enrolled</span>
                </div>
                {courseMessage ? <p className="statusText">{courseMessage}</p> : null}
                <div className="twoColumnGrid">
                  <div>
                    <h3>Available courses</h3>
                    <div className="stackedCards">
                      {courses.length ? courses.map((course) => (
                        <div key={course.id} className="stackCard">
                          <div>
                            <p>{course.code} · {course.title}</p>
                            <small>{course.semester} · {course.academicYear}</small>
                          </div>
                          <button type="button" className="secondaryButton" onClick={() => registerCourse(course.id)}>
                            Register
                          </button>
                        </div>
                      )) : <p className="emptyState">No courses available yet.</p>}
                    </div>
                  </div>
                  <div>
                    <h3>My enrollments</h3>
                    <div className="stackedCards">
                      {enrollments.length ? enrollments.map((enrollment) => (
                        <div key={enrollment.id} className="stackCard">
                          <div>
                            <p>{enrollment.course.code} · {enrollment.course.title}</p>
                            <small>Enrolled {new Date(enrollment.enrolledAt).toLocaleDateString()}</small>
                          </div>
                          <button type="button" className="secondaryButton danger" onClick={() => dropCourse(enrollment.course.id)}>
                            Drop
                          </button>
                        </div>
                      )) : <p className="emptyState">You are not enrolled in any courses yet.</p>}
                    </div>
                  </div>
                </div>
              </article>

              <article className="panel sectionPanel" id="grades">
                <div className="panelHeader">
                  <h2>Transcript totals</h2>
                  <span>{grades.length} entries</span>
                </div>
                <div className="metricInline">
                  <div>
                    <p>Total earned</p>
                    <strong>{totalEarnedMarks}</strong>
                  </div>
                  <div>
                    <p>Total possible</p>
                    <strong>{totalPossibleMarks}</strong>
                  </div>
                  <div>
                    <p>Average</p>
                    <strong>{transcriptAverage === null ? "—" : `${transcriptAverage}%`}</strong>
                  </div>
                </div>
                <p className="statusText">Transcript reporting now uses marks and averages instead of GPA.</p>
              </article>

              <article className="panel sectionPanel">
                <div className="panelHeader">
                  <h2>Grade breakdown</h2>
                  <span>{grades.length} results</span>
                </div>
                <div className="stackedCards">
                  {grades.length ? grades.map((grade) => (
                    <div key={grade.id} className="gradeCard">
                      <div>
                        <p>{grade.courseTitle}</p>
                        <strong>{grade.assessmentTitle}</strong>
                        <small>{grade.type} · {grade.marks}/{grade.totalMarks} marks</small>
                      </div>
                      <div className="gradePillRow">
                        <span className="gradePill">{grade.percent}%</span>
                        <span className="gradePill muted">{grade.finalGrade}</span>
                      </div>
                    </div>
                  )) : <p className="emptyState">Grades will appear here once teachers enter assessments.</p>}
                </div>
              </article>
            </section>
          ) : null}

          {currentUser.role === "TEACHER" ? (
            <section className="roleSection">
              <article className="panel sectionPanel" id="exams">
                <div className="panelHeader">
                  <h2>Create Assessment</h2>
                  <span>{assessments.length} existing</span>
                </div>
                {assessmentMessage ? <p className="statusText">{assessmentMessage}</p> : null}
                <form className="formGrid" onSubmit={createAssessment}>
                  <label>
                    Course
                    <select
                      value={assessmentForm.courseId}
                      onChange={(event) => setAssessmentForm({ ...assessmentForm, courseId: event.target.value })}
                      required
                    >
                      <option value="">Select course</option>
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>{course.code} · {course.title}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Type
                    <select
                      value={assessmentForm.type}
                      onChange={(event) => setAssessmentForm({ ...assessmentForm, type: event.target.value as AssessmentFormState["type"] })}
                    >
                      <option value="ASSIGNMENT">Assignment</option>
                      <option value="EXAM">Exam</option>
                      <option value="QUIZ">Quiz</option>
                    </select>
                  </label>
                  <label>
                    Title
                    <input value={assessmentForm.title} onChange={(event) => setAssessmentForm({ ...assessmentForm, title: event.target.value })} />
                  </label>
                  <label>
                    Total marks
                    <input type="number" min="1" value={assessmentForm.totalMarks} onChange={(event) => setAssessmentForm({ ...assessmentForm, totalMarks: event.target.value })} />
                  </label>
                  <label>
                    Due date
                    <input type="datetime-local" value={assessmentForm.dueDate} onChange={(event) => setAssessmentForm({ ...assessmentForm, dueDate: event.target.value })} />
                  </label>
                  <button type="submit" className="primaryButton">Create assessment</button>
                </form>
              </article>

              <article className="panel sectionPanel" id="grade-entry">
                <div className="panelHeader">
                  <h2>Record Grade</h2>
                  <span>{assessments.length} assessments</span>
                </div>
                {gradeMessage ? <p className="statusText">{gradeMessage}</p> : null}
                <form className="formGrid" onSubmit={saveGrade}>
                  <label>
                    Assessment
                    <select
                      value={gradeForm.assessmentId}
                      onChange={(event) => setGradeForm({ ...gradeForm, assessmentId: event.target.value })}
                      required
                    >
                      <option value="">Select assessment</option>
                      {assessments.map((assessment) => (
                        <option key={assessment.id} value={assessment.id}>
                          {assessment.course.code} · {assessment.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Student
                    <select
                      value={gradeForm.studentId}
                      onChange={(event) => setGradeForm({ ...gradeForm, studentId: event.target.value })}
                      required
                    >
                      <option value="">Select student</option>
                      {studentOptions.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.studentId} · {student.user.fullName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Marks
                    <input type="number" min="0" value={gradeForm.marks} onChange={(event) => setGradeForm({ ...gradeForm, marks: event.target.value })} />
                  </label>
                  <label>
                    Feedback
                    <input value={gradeForm.feedback} onChange={(event) => setGradeForm({ ...gradeForm, feedback: event.target.value })} />
                  </label>
                  <button type="submit" className="primaryButton">Save grade</button>
                </form>
              </article>

              <article className="panel sectionPanel">
                <div className="panelHeader">
                  <h2>Assessment library</h2>
                  <span>Current records</span>
                </div>
                <div className="stackedCards">
                  {assessments.length ? assessments.map((assessment) => (
                    <div key={assessment.id} className="stackCard">
                      <div>
                        <p>{assessment.course.code} · {assessment.title}</p>
                        <small>{assessment.type} · {assessment.totalMarks} total marks</small>
                      </div>
                    </div>
                  )) : <p className="emptyState">No assessments yet.</p>}
                </div>
              </article>
            </section>
          ) : null}

          {currentUser.role === "ADMIN" ? (
            <section className="roleSection">
              <article className="panel sectionPanel" id="courses">
                <div className="panelHeader">
                  <h2>Create Course</h2>
                  <span>{courses.length} courses</span>
                </div>
                {courseMessage ? <p className="statusText">{courseMessage}</p> : null}
                <form className="formGrid" onSubmit={createCourse}>
                  <label>
                    Code
                    <input value={courseForm.code} onChange={(event) => setCourseForm({ ...courseForm, code: event.target.value })} />
                  </label>
                  <label>
                    Title
                    <input value={courseForm.title} onChange={(event) => setCourseForm({ ...courseForm, title: event.target.value })} />
                  </label>
                  <label>
                    Semester
                    <input value={courseForm.semester} onChange={(event) => setCourseForm({ ...courseForm, semester: event.target.value })} />
                  </label>
                  <label>
                    Academic year
                    <input value={courseForm.academicYear} onChange={(event) => setCourseForm({ ...courseForm, academicYear: event.target.value })} />
                  </label>
                  <label className="spanTwo">
                    Description
                    <textarea value={courseForm.description} onChange={(event) => setCourseForm({ ...courseForm, description: event.target.value })} />
                  </label>
                  <label>
                    Teacher
                    <select value={courseForm.teacherId} onChange={(event) => setCourseForm({ ...courseForm, teacherId: event.target.value })}>
                      <option value="">Unassigned</option>
                      {teacherOptions.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.user.fullName}{teacher.department ? ` · ${teacher.department}` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button type="submit" className="primaryButton">Create course</button>
                </form>
              </article>

              <article className="panel sectionPanel">
                <div className="panelHeader">
                  <h2>Course catalog</h2>
                  <span>All records</span>
                </div>
                <div className="stackedCards">
                  {courses.length ? courses.map((course) => (
                    <div key={course.id} className="stackCard">
                      <div>
                        <p>{course.code} · {course.title}</p>
                        <small>{course.semester} · {course.academicYear}</small>
                      </div>
                    </div>
                  )) : <p className="emptyState">No courses created yet.</p>}
                </div>
              </article>
            </section>
          ) : null}
        </section>
      </div>

      <footer className="portalFooter">
        <div className="portalFooterBrand">
          <img className="brandLogo brandLogoSmall" src={logoSrc} alt="Hayrenzi logo" />
          <div>
            <strong>Hayrenzi Smart School System</strong>
            <span>Portal for registration, exams, grading, and student services.</span>
          </div>
        </div>
        <p>Copyright 2026 Hayrenzi. Built for academic operations and role-based access.</p>
      </footer>
    </main>
  ) : (
    <main className="authPage">
      <section className="authPromoColumn">
        <header className="authHeaderBar">
          <div className="portalBrand compact">
            <img className="brandLogo" src={logoSrc} alt="Hayrenzi logo" />
            <div>
              <strong>Hayrenzi</strong>
              <span>Smart School System</span>
            </div>
          </div>
          <div className="authHeaderLink">Home</div>
        </header>

        <section className="landingTicker" id="calendar" aria-label="Academic highlights">
          <p className="landingTickerTitle">2025/26 Academic Highlights</p>
          <div className="landingTickerItems">
            <span>Entrance Exam Registration: Jan 12 - Jan 30</span>
            <span>Freshman Orientation: Feb 13</span>
            <span>Program Preference Submission: Feb 14 - Feb 16</span>
          </div>
        </section>

        <article className="authHeroCard" id="freshman">
          <div className="authHeroText">
            <p className="eyebrow">University portal</p>
            <h1>Modern school operations with a cleaner, calmer landing page.</h1>
            <p>
              Admissions, registration, exams, grades, announcements, and student services live behind one branded entry point.
            </p>
          </div>
          <div className="authHeroStats">
            <div>
              <strong>3</strong>
              <span>core roles</span>
            </div>
            <div>
              <strong>1</strong>
              <span>secure portal</span>
            </div>
            <div>
              <strong>24/7</strong>
              <span>availability</span>
            </div>
          </div>
        </article>

        <article className="promoCard promoMain" id="exams">
          <div className="promoThumb promoThumbExams" />
          <div className="promoCopy">
            <h2>Online Exams</h2>
            <p>Prospective applicants and students can access examination and portal services in one place.</p>
          </div>
        </article>

        <article className="promoCard promoSecondary" id="admission">
          <div className="promoThumb promoThumbAdmission" />
          <div className="promoCopy">
            <h2>Apply for Admission</h2>
            <p>New applicants can create an account, submit forms, and track their progress from the portal.</p>
          </div>
        </article>

        <article className="promoCard promoSecondary" id="programs">
          <div className="promoThumb promoThumbServices" />
          <div className="promoCopy">
            <h2>Student Services</h2>
            <p>Registration, grades, announcements, and service requests are organized into role-based dashboards.</p>
          </div>
        </article>
      </section>

      <section className="authPanelColumn">
        <div className="authBannerArt">
          <div className="authBannerArc" />
          <img className="authBannerSealImage" src={logoSrc} alt="Hayrenzi logo" />
        </div>

        <section className="authCard">
          <h1>Login to your account</h1>
          <div className="authTabs">
            <button type="button" className={authMode === "login" ? "authTab active" : "authTab"} onClick={() => setAuthMode("login")}>
              Login
            </button>
            <button type="button" className={authMode === "register" ? "authTab active" : "authTab"} onClick={() => setAuthMode("register")}>
              Register
            </button>
          </div>

          <form className="authForm" onSubmit={handleAuthSubmit}>
            {authMode === "register" ? (
              <label>
                Full name
                <input value={authForm.fullName} onChange={(event) => setAuthForm({ ...authForm, fullName: event.target.value })} required />
              </label>
            ) : null}
            <label>
              Email
              <input type="email" value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} required />
            </label>
            <label>
              Password
              <input type="password" value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} required />
            </label>
            {authMode === "register" ? (
              <label>
                Role
                <select value={authForm.role} onChange={(event) => setAuthForm({ ...authForm, role: event.target.value as DashboardRole })}>
                  {roleTabs.map((tab) => (
                    <option key={tab.role} value={tab.role}>{tab.label}</option>
                  ))}
                </select>
              </label>
            ) : null}
            {authError ? <p className="statusText error">{authError}</p> : null}
            <button type="submit" className="primaryButton" disabled={authLoading}>
              {authLoading ? "Working..." : authMode === "login" ? "Login" : "Create account"}
            </button>
            <p className="authFootnote">Use a school role to enter the appropriate dashboard after login.</p>
          </form>
        </section>

        <footer className="authFooter">
          <strong>Hayrenzi Smart School System</strong>
          <span>Registration, exams, grades, announcements, and student services in one portal.</span>
        </footer>
      </section>
    </main>
  );
}

export default App;
