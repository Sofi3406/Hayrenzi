import { UserRole } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRoles } from "../middleware/auth";
import { calculateFinalGrade, calculateGpa, calculatePercentage } from "../utils/grades";

const assessmentSchema = z.object({
  courseId: z.string().min(1),
  type: z.enum(["ASSIGNMENT", "EXAM", "QUIZ"]),
  title: z.string().min(2),
  totalMarks: z.number().positive(),
  dueDate: z.string().datetime().optional(),
});

const gradeEntrySchema = z.object({
  studentId: z.string().min(1),
  marks: z.number().nonnegative(),
  feedback: z.string().optional(),
});

export const gradeRouter = Router();

gradeRouter.get("/assessments", requireAuth, async (_req, res, next) => {
  try {
    const assessments = await prisma.assessment.findMany({
      include: {
        course: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ assessments });
  } catch (error) {
    next(error);
  }
});

gradeRouter.post("/assessments", requireAuth, requireRoles(UserRole.TEACHER, UserRole.ADMIN), async (req, res, next) => {
  try {
    const payload = assessmentSchema.parse(req.body);

    const assessment = await prisma.assessment.create({
      data: {
        courseId: payload.courseId,
        type: payload.type,
        title: payload.title,
        totalMarks: payload.totalMarks,
        dueDate: payload.dueDate ? new Date(payload.dueDate) : null,
      },
      include: {
        course: true,
      },
    });

    res.status(201).json({ assessment });
  } catch (error) {
    next(error);
  }
});

gradeRouter.patch("/assessments/:id", requireAuth, requireRoles(UserRole.TEACHER, UserRole.ADMIN), async (req, res, next) => {
  try {
    const payload = assessmentSchema.partial().parse(req.body);

    const assessment = await prisma.assessment.update({
      where: { id: req.params.id },
      data: {
        ...payload,
        dueDate: payload.dueDate ? new Date(payload.dueDate) : undefined,
      },
      include: {
        course: true,
      },
    });

    res.json({ assessment });
  } catch (error) {
    next(error);
  }
});

gradeRouter.post(
  "/assessments/:id/grades",
  requireAuth,
  requireRoles(UserRole.TEACHER, UserRole.ADMIN),
  async (req, res, next) => {
    try {
      const payload = gradeEntrySchema.parse(req.body);
      const assessment = await prisma.assessment.findUnique({ where: { id: req.params.id } });
      if (!assessment) {
        return res.status(404).json({ message: "Assessment not found." });
      }

      const grade = await prisma.grade.upsert({
        where: {
          studentId_assessmentId: {
            studentId: payload.studentId,
            assessmentId: assessment.id,
          },
        },
        create: {
          studentId: payload.studentId,
          assessmentId: assessment.id,
          marks: payload.marks,
          feedback: payload.feedback,
        },
        update: {
          marks: payload.marks,
          feedback: payload.feedback,
        },
      });

      const percent = calculatePercentage(grade.marks, assessment.totalMarks);
      const finalGrade = calculateFinalGrade(percent);

      res.status(201).json({
        grade: {
          ...grade,
          percent,
          finalGrade,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

gradeRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({
      where: { userId: req.user!.id },
      include: {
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

    if (!student) {
      return res.status(404).json({ message: "Student profile not found." });
    }

    const gradeRows = student.grades.map((grade) => {
      const percent = calculatePercentage(grade.marks, grade.assessment.totalMarks);
      return {
        id: grade.id,
        assessmentTitle: grade.assessment.title,
        courseTitle: grade.assessment.course.title,
        type: grade.assessment.type,
        marks: grade.marks,
        totalMarks: grade.assessment.totalMarks,
        percent,
        finalGrade: calculateFinalGrade(percent),
        feedback: grade.feedback,
        updatedAt: grade.updatedAt,
      };
    });

    const gpa = calculateGpa(gradeRows.map((grade) => grade.percent));

    res.json({
      grades: gradeRows,
      gpa,
      student: {
        studentId: student.studentId,
        gradeLevel: student.gradeLevel,
        section: student.section,
      },
    });
  } catch (error) {
    next(error);
  }
});
