const express = require("express");
const router = express.Router();
const artifactController = require("../controllers/artifact.controller");
const { authorizeRoles } = require("../middlewares/auth.middleware");

router.post("/upload-url", authorizeRoles("STUDENT", "ADMIN"), artifactController.requestUploadUrl);
router.post("/metadata", authorizeRoles("STUDENT", "ADMIN"), artifactController.submitMetadata);
router.post("/verify", authorizeRoles("ADMIN"), artifactController.verifyArtifact);
router.get("/code/:code", authorizeRoles("FACULTY_ADMIN", "ADMIN"), artifactController.checkConfirmationCode);
router.get("/search", artifactController.searchArtifacts);
router.get("/:artifactId/recommendations", artifactController.getRecommendations);
router.get("/analytics", artifactController.getAnalytics);

module.exports = router;