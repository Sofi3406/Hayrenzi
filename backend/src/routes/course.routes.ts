import { UserRole } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRoles } from "../middleware/auth";

const createCourseSchema = z.object({
  code: z.string().min(2),
  title: z.string().min(2),
  description: z.string().optional(),
  semester: z.string().min(1),
  academicYear: z.string().min(4),
  teacherId: z.string().optional(),
});

const updateCourseSchema = createCourseSchema.partial();

export const courseRouter = Router();

courseRouter.get("/", requireAuth, async (req, res, next) => {
  try {
    const courses = await prisma.course.findMany({
      include: {
        teacher: {
          include: {
            user: {
              select: { fullName: true, email: true },
            },
          },
        },
        enrollments: true,
      },
      orderBy: { updatedAt: "desc" },
    });

    res.json({ courses });
  } catch (error) {
    next(error);
  }
});

courseRouter.post("/", requireAuth, requireRoles(UserRole.ADMIN), async (req, res, next) => {
  try {
    const payload = createCourseSchema.parse(req.body);

    const existing = await prisma.course.findUnique({ where: { code: payload.code } });
    if (existing) {
      return res.status(409).json({ message: "Course code already exists." });
    }

    const course = await prisma.course.create({ data: payload });
    res.status(201).json({ course });
  } catch (error) {
    next(error);
  }
});

courseRouter.patch("/:id", requireAuth, requireRoles(UserRole.ADMIN), async (req, res, next) => {
  try {
    const payload = updateCourseSchema.parse(req.body);
    const course = await prisma.course.update({
      where: { id: req.params.id },
      data: payload,
    });

    res.json({ course });
  } catch (error) {
    next(error);
  }
});

courseRouter.delete("/:id", requireAuth, requireRoles(UserRole.ADMIN), async (req, res, next) => {
  try {
    await prisma.course.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

courseRouter.post("/:id/register", requireAuth, requireRoles(UserRole.STUDENT), async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
    if (!student) {
      return res.status(404).json({ message: "Student profile not found." });
    }

    const course = await prisma.course.findUnique({ where: { id: req.params.id } });
    if (!course) {
      return res.status(404).json({ message: "Course not found." });
    }

    const existing = await prisma.courseEnrollment.findUnique({
      where: {
        studentId_courseId: {
          studentId: student.id,
          courseId: course.id,
        },
      },
    });

    if (existing) {
      return res.status(409).json({ message: "Already registered for this course." });
    }

    const enrollment = await prisma.courseEnrollment.create({
      data: {
        studentId: student.id,
        courseId: course.id,
      },
      include: {
        course: true,
      },
    });

    res.status(201).json({ enrollment });
  } catch (error) {
    next(error);
  }
});

courseRouter.post("/:id/drop", requireAuth, requireRoles(UserRole.STUDENT), async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
    if (!student) {
      return res.status(404).json({ message: "Student profile not found." });
    }

    await prisma.courseEnrollment.delete({
      where: {
        studentId_courseId: {
          studentId: student.id,
          courseId: req.params.id,
        },
      },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

courseRouter.get("/me/enrollments", requireAuth, requireRoles(UserRole.STUDENT), async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({ where: { userId: req.user!.id } });
    if (!student) {
      return res.status(404).json({ message: "Student profile not found." });
    }

    const enrollments = await prisma.courseEnrollment.findMany({
      where: { studentId: student.id },
      include: { course: true },
      orderBy: { enrolledAt: "desc" },
    });

    res.json({ enrollments });
  } catch (error) {
    next(error);
  }
});
