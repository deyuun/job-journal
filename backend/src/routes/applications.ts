import { Router } from "express";
import { handleCreate, handleDate, handleDelete, handleDetails, handleList, handleReread, handleStage, importApplicationsController } from "../controllers/applications.js";

export const router = Router();

router.post("/", handleCreate);
router.get("/", handleList);
router.post("/import", importApplicationsController);
router.patch("/:id/stage", handleStage);
router.patch("/:id/date", handleDate);
router.patch("/:id/details", handleDetails);
router.post("/:id/reread", handleReread);
router.delete("/:id", handleDelete);