const express = require("express");
const router = express.Router();

const {
  createPost,
  getAllPosts,
  getUserPosts,
  getUserProfileData,
  likePost,
  commentPost,
  deletePost,
  deleteComment,
  likeComment,
} = require("../controllers/postController");

const auth = require("../middleware/authMiddleware");


router.post("/", auth, createPost);
router.get("/", getAllPosts);


router.get("/profile/:userId", auth, getUserProfileData);
router.get("/user/:userId", auth, getUserPosts);


router.put("/like/:id", auth, likePost);
router.post("/comment/:id", auth, commentPost);

router.delete("/:id", auth, deletePost);

router.delete("/:postId/comment/:commentId", auth, deleteComment);


router.put("/:postId/comment/:commentId/like", auth, likeComment);

module.exports = router;