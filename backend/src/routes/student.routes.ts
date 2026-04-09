import multer from "multer";
import { UserRole } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRoles } from "../middleware/auth";

const upload = multer({
  storage: multer.diskStorage({
    destination: "uploads/students",
    filename: (_req, file, cb) => {
      cb(null, `${Date.now()}-${file.originalname}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const createStudentSchema = z.object({
  userId: z.string().min(1),
  studentId: z.string().min(2),
  gradeLevel: z.string().min(1),
  section: z.string().min(1),
});

const updateStudentSchema = z.object({
  gradeLevel: z.string().min(1).optional(),
  section: z.string().min(1).optional(),
  documents: z.array(z.string()).optional(),
});

const updatePersonalInfoSchema = z.object({
  phone: z.string().min(6).optional(),
  address: z.string().min(4).optional(),
  preferredLanguage: z.enum(["ENGLISH", "AMHARIC", "SILTIGNA"]).optional(),
});

export const studentRouter = Router();

studentRouter.post(
  "/",
  requireAuth,
  requireRoles(UserRole.ADMIN),
  upload.single("photo"),
  async (req, res, next) => {
    try {
      const payload = createStudentSchema.parse(req.body);

      const existingByStudentId = await prisma.student.findUnique({
        where: { studentId: payload.studentId },
      });

      if (existingByStudentId) {
        return res.status(409).json({ message: "Student ID already exists." });
      }

      const existingByUser = await prisma.student.findUnique({ where: { userId: payload.userId } });
      if (existingByUser) {
        return res.status(409).json({ message: "User already linked to a student profile." });
      }

      const student = await prisma.student.create({
        data: {
          userId: payload.userId,
          studentId: payload.studentId,
          gradeLevel: payload.gradeLevel,
          section: payload.section,
          profilePhoto: req.file ? req.file.path : null,
        },
      });

      return res.status(201).json({ student });
    } catch (error) {
      next(error);
    }
  }
);

studentRouter.get("/", requireAuth, requireRoles(UserRole.ADMIN), async (_req, res, next) => {
  try {
    const students = await prisma.student.findMany({
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ students });
  } catch (error) {
    next(error);
  }
});

studentRouter.get("/me", requireAuth, requireRoles(UserRole.STUDENT), async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({
      where: { userId: req.user!.id },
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
      },
    });

    if (!student) {
      return res.status(404).json({ message: "Student profile not found." });
    }

    return res.json({ student });
  } catch (error) {
    next(error);
  }
});

studentRouter.patch("/me", requireAuth, requireRoles(UserRole.STUDENT), async (req, res, next) => {
  try {
    const payload = updatePersonalInfoSchema.parse(req.body);

    const updatedUser = await prisma.user.update({
      where: { id: req.user!.id },
      data: payload,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        address: true,
        preferredLanguage: true,
      },
    });

    return res.json({ user: updatedUser });
  } catch (error) {
    next(error);
  }
});

studentRouter.get("/select", requireAuth, requireRoles(UserRole.ADMIN, UserRole.TEACHER), async (_req, res, next) => {
  try {
    const students = await prisma.student.findMany({
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({
      students: students.map((student) => ({
        id: student.id,
        studentId: student.studentId,
        gradeLevel: student.gradeLevel,
        section: student.section,
        user: student.user,
      })),
    });
  } catch (error) {
    next(error);
  }
});

studentRouter.patch("/:id", requireAuth, requireRoles(UserRole.ADMIN), async (req, res, next) => {
  try {
    const rawId = req.params.id;
    const studentRecordId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!studentRecordId) {
      return res.status(400).json({ message: "Student record id is required." });
    }

    const payload = updateStudentSchema.parse(req.body);

    const student = await prisma.student.update({
      where: { id: studentRecordId },
      data: payload,
    });

    return res.json({ student });
  } catch (error) {
    next(error);
  }
});

studentRouter.delete("/:id", requireAuth, requireRoles(UserRole.ADMIN), async (req, res, next) => {
  try {
    const rawId = req.params.id;
    const studentRecordId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!studentRecordId) {
      return res.status(400).json({ message: "Student record id is required." });
    }

    await prisma.student.delete({
      where: { id: studentRecordId },
    });

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
});
