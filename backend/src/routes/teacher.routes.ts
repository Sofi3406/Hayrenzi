import { UserRole } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRoles } from "../middleware/auth";

export const teacherRouter = Router();

teacherRouter.get("/select", requireAuth, requireRoles(UserRole.ADMIN), async (_req, res, next) => {
  try {
    const teachers = await prisma.teacher.findMany({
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
      teachers: teachers.map((teacher) => ({
        id: teacher.id,
        department: teacher.department,
        user: teacher.user,
      })),
    });
  } catch (error) {
    next(error);
  }
});