const express = require("express");
const router = express.Router();

const auth = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");

const {
  getProfile,
  updateProfile
} = require("../controllers/profileController");


router.get("/:id", auth, getProfile);


router.put(
  "/:id",
  auth,
  upload.single("profileImage"),
  updateProfile
);

module.exports = router;