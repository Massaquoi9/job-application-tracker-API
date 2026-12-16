import { Router } from "express";
import * as applications from "../controllers/applications.js";
import { validate } from "../middleware/validate.js";
import { createBody, updateBody, idParams, listQuery } from "../schemas/applications.js";

const router = Router();

router.get("/", validate({ query: listQuery }), applications.list);
router.get("/:id", validate({ params: idParams }), applications.getOne);
router.post("/", validate({ body: createBody }), applications.create);
router.patch("/:id", validate({ params: idParams, body: updateBody }), applications.update);
router.delete("/:id", validate({ params: idParams }), applications.remove);

export default router;