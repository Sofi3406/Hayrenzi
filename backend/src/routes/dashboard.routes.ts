import { UserRole } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRoles } from "../middleware/auth";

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

type DashboardPayload = {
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

const roleSchema = z.enum(["ADMIN", "TEACHER", "STUDENT"]);

export const dashboardRouter = Router();

dashboardRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const role = roleSchema.parse(req.user?.role);
    const dashboard = await buildDashboard(role, req.user!.id);

    res.json({ dashboard });
  } catch (error) {
    next(error);
  }
});

dashboardRouter.get("/preview/:role", async (req, res, next) => {
  try {
    const role = roleSchema.parse(req.params.role.toUpperCase());
    const dashboard = await buildDashboard(role);

    res.json({ dashboard });
  } catch (error) {
    next(error);
  }
});

async function buildDashboard(role: DashboardRole, userId?: string): Promise<DashboardPayload> {
  if (role === "ADMIN") {
    return buildAdminDashboard();
  }

  if (role === "TEACHER") {
    return buildTeacherDashboard(userId);
  }

  return buildStudentDashboard(userId);
}

async function buildAdminDashboard(): Promise<DashboardPayload> {
  const [studentCount, teacherCount, courseCount, applicationCount, announcementCount, teachers, announcements] =
    await Promise.all([
      prisma.student.count(),
      prisma.teacher.count(),
      prisma.course.count(),
      prisma.selfSponsoredApplication.count(),
      prisma.announcement.count(),
      prisma.teacher.findMany({
        select: {
          department: true,
        },
      }),
      prisma.announcement.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          title: true,
          body: true,
          createdAt: true,
          createdBy: {
            select: {
              fullName: true,
              role: true,
            },
          },
        },
      }),
    ]);

  const departmentCounts = teachers.reduce<Record<string, number>>((accumulator, teacher) => {
    const department = teacher.department?.trim() || "Unassigned";
    accumulator[department] = (accumulator[department] ?? 0) + 1;
    return accumulator;
  }, {});

  return {
    role: "ADMIN",
    title: "Admin Dashboard",
    subtitle: "System overview, approvals, and school-wide oversight.",
    metrics: [
      { label: "Students", value: String(studentCount), detail: "registered learners" },
      { label: "Teachers", value: String(teacherCount), detail: "active instructors" },
      { label: "Courses", value: String(courseCount), detail: "available offerings" },
      { label: "Applications", value: String(applicationCount), detail: `${announcementCount} announcements published` },
    ],
    spotlight: [
      { title: "Pending applications", value: String(applicationCount), description: "Self-sponsored intake queue" },
      { title: "School departments", value: String(Object.keys(departmentCounts).length), description: "Tracked from teacher profiles" },
      { title: "Announcements", value: String(announcementCount), description: "Latest communications" },
    ],
    listTitle: "Department summary",
    listItems: Object.entries(departmentCounts).map(([department, count]) => ({
      title: department,
      detail: `${count} teacher${count === 1 ? "" : "s"}`,
    })),
    announcementTitle: "Latest announcements",
    announcements: announcements.map((announcement) => ({
      title: announcement.title,
      detail: announcement.body,
      meta: `${announcement.createdBy.fullName} · ${announcement.createdBy.role}`,
    })),
    footerNote: "Admin controls should later connect to approvals, reports, and system-wide analytics.",
  };
}

async function buildTeacherDashboard(userId?: string): Promise<DashboardPayload> {
  const teacher = await prisma.teacher.findFirst({
    where: userId ? { userId } : undefined,
    include: {
      user: {
        select: {
          fullName: true,
        },
      },
      assignedCourses: {
        include: {
          enrollments: true,
          assessments: {
            include: {
              grades: true,
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      },
    },
  });

  const announcements = await prisma.announcement.findMany({
    orderBy: { createdAt: "desc" },
    take: 4,
    select: {
      title: true,
      body: true,
      createdAt: true,
      createdBy: {
        select: {
          fullName: true,
          role: true,
        },
      },
    },
  });

  const assignedCourses = teacher?.assignedCourses ?? [];
  const spotlight = assignedCourses.slice(0, 3).map((course) => ({
    title: course.title,
    value: `${course.enrollments.length} students`,
    description: `${course.semester} · ${course.academicYear}`,
  }));

  const listItems = assignedCourses.length
    ? assignedCourses.map((course) => {
        const average = computeCourseAverage(course.assessments);
        return {
          title: `${course.code} · ${course.title}`,
          detail: `${course.enrollments.length} enrolled students`,
          meta: average ? `Average performance ${average}%` : "No grades entered yet",
        };
      })
    : [
        {
          title: "No assigned courses yet",
          detail: "Assign courses to unlock grading and assessment dashboards.",
        },
      ];

  return {
    role: "TEACHER",
    title: `Teacher Dashboard${teacher?.user.fullName ? ` · ${teacher.user.fullName}` : ""}`,
    subtitle: "Assigned courses, learner progress, and teaching workload.",
    metrics: [
      { label: "Assigned courses", value: String(assignedCourses.length), detail: "current load" },
      { label: "Assessments", value: String(assignedCourses.reduce((sum, course) => sum + course.assessments.length, 0)), detail: "active items" },
      { label: "Students", value: String(assignedCourses.reduce((sum, course) => sum + course.enrollments.length, 0)), detail: "across courses" },
      { label: "Announcements", value: String(announcements.length), detail: "recent school updates" },
    ],
    spotlight: spotlight.length
      ? spotlight
      : [
          { title: "Course load", value: "0", description: "No courses assigned yet" },
          { title: "Assessment queue", value: "0", description: "No current assessments" },
          { title: "Student performance", value: "—", description: "Will appear once grades are entered" },
        ],
    listTitle: "Course overview",
    listItems,
    announcementTitle: "Recent announcements",
    announcements: announcements.map((announcement) => ({
      title: announcement.title,
      detail: announcement.body,
      meta: `${announcement.createdBy.fullName} · ${announcement.createdBy.role}`,
    })),
    footerNote: "Teacher dashboards will later connect to grade entry, resource uploads, and student analytics.",
  };
}

async function buildStudentDashboard(userId?: string): Promise<DashboardPayload> {
  const student = await prisma.student.findFirst({
    where: userId ? { userId } : undefined,
    include: {
      user: {
        select: {
          fullName: true,
          email: true,
          phone: true,
          address: true,
          preferredLanguage: true,
        },
      },
      enrollments: {
        include: {
          course: true,
        },
      },
      grades: {
        include: {
          assessment: {
            include: {
              course: true,
            },
          },
        },
      },
    },
  });

  const announcements = await prisma.announcement.findMany({
    orderBy: { createdAt: "desc" },
    take: 4,
    select: {
      title: true,
      body: true,
      createdAt: true,
      createdBy: {
        select: {
          fullName: true,
          role: true,
        },
      },
    },
  });

  const enrolledCourses = student?.enrollments ?? [];
  const averagePercent = student ? computeStudentAverage(student.grades) : null;
  const totalEarnedMarks = student
    ? student.grades.reduce((sum, grade) => sum + grade.marks, 0)
    : 0;
  const totalPossibleMarks = student
    ? student.grades.reduce((sum, grade) => sum + grade.assessment.totalMarks, 0)
    : 0;

  return {
    role: "STUDENT",
    title: `Student Dashboard${student?.user.fullName ? ` · ${student.user.fullName}` : ""}`,
    subtitle: "Personal profile, enrollments, grades, and school updates.",
    metrics: [
      { label: "Registered courses", value: String(enrolledCourses.length), detail: "active enrollments" },
      { label: "Total marks", value: `${totalEarnedMarks}/${totalPossibleMarks || 0}`, detail: "earned vs possible" },
      { label: "Average", value: averagePercent === null ? "—" : `${averagePercent}%`, detail: "across assessments" },
      { label: "Announcements", value: String(announcements.length), detail: "latest school updates" },
    ],
    spotlight: student
      ? [
          { title: "Student ID", value: student.studentId, description: `${student.gradeLevel} · ${student.section}` },
          { title: "Preferred language", value: student.user.preferredLanguage, description: "UI language preference" },
          { title: "Contact", value: student.user.phone ?? "Not set", description: student.user.email },
        ]
      : [
          { title: "Student profile", value: "Not found", description: "Create a student record to unlock this view" },
          { title: "Course enrollments", value: "0", description: "No active student profile" },
          { title: "Grade summary", value: "—", description: "No data available yet" },
        ],
    listTitle: "Transcript summary",
    listItems: student?.grades.length
      ? student.grades.map((grade) => {
          const percent = calculateStudentGradePercent(grade);

          return {
            title: `${grade.assessment.course.code} · ${grade.assessment.title}`,
            detail: `${grade.marks}/${grade.assessment.totalMarks} marks`,
            meta: `${percent}% average`,
          };
        })
      : [
          {
            title: "No transcript entries yet",
            detail: "Grades will appear here once teachers enter assessments.",
          },
        ],
    announcementTitle: "Recent announcements",
    announcements: announcements.map((announcement) => ({
      title: announcement.title,
      detail: announcement.body,
      meta: `${announcement.createdBy.fullName} · ${announcement.createdBy.role}`,
    })),
    footerNote: "Student dashboards will later connect to transcripts, borrowing history, and meal feedback.",
  };
}

function calculateStudentGradePercent(grade: { marks: number; assessment: { totalMarks: number } }): number {
  return Math.round((grade.marks / grade.assessment.totalMarks) * 1000) / 10;
}

function computeCourseAverage(assessments: Array<{ grades: Array<{ marks: number; assessmentId: string }> }>): number | null {
  const percentages = assessments.flatMap((assessment) => assessment.grades.map((grade) => grade.marks));

  if (!percentages.length) {
    return null;
  }

  const total = percentages.reduce((sum, item) => sum + item, 0);
  return Math.round((total / percentages.length) * 10) / 10;
}

function computeStudentAverage(grades: Array<{ marks: number; assessment: { totalMarks: number } }>): number | null {
  if (!grades.length) {
    return null;
  }

  const percentages = grades.map((grade) => (grade.marks / grade.assessment.totalMarks) * 100);
  const total = percentages.reduce((sum, value) => sum + value, 0);
  return Math.round((total / percentages.length) * 10) / 10;
}
