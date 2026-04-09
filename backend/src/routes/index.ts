import { Router } from "express";
import { authRouter } from "./auth.routes";
import { dashboardRouter } from "./dashboard.routes";
import { courseRouter } from "./course.routes";
import { gradeRouter } from "./grade.routes";
import { studentRouter } from "./student.routes";
import { teacherRouter } from "./teacher.routes";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "hayrenzi-backend" });
});

apiRouter.use("/auth", authRouter);
apiRouter.use("/dashboard", dashboardRouter);
apiRouter.use("/courses", courseRouter);
apiRouter.use("/grades", gradeRouter);
apiRouter.use("/students", studentRouter);
apiRouter.use("/teachers", teacherRouter);
