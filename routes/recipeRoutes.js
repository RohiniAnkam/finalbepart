const express = require("express");
const jwt = require("jsonwebtoken");
const Recipe = require("../models/Recipe");

const router = express.Router();

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ message: "No token provided" });
  }

  const parts = authHeader.split(" ");

  if (parts.length !== 2) {
    return res.status(401).json({ message: "Invalid token format" });
  }

  try {
    const decoded = jwt.verify(parts[1].trim(), process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
};

const getUserId = (req) => {
  return req.user.id || req.user._id || req.user.userId;
};

const calculateRating = (recipe) => {
  if (!recipe.ratings || recipe.ratings.length === 0) {
    recipe.rating = 0;
    return;
  }

  const total = recipe.ratings.reduce((sum, r) => sum + r.value, 0);
  recipe.rating = Math.round(total / recipe.ratings.length);
};

/* FIX OLD DATA - RUN ONCE */
router.put("/fix/all", async (req, res) => {
  try {
    const recipes = await Recipe.find();

    for (const recipe of recipes) {
      if (!Array.isArray(recipe.likes)) recipe.likes = [];
      if (!Array.isArray(recipe.comments)) recipe.comments = [];
      if (!Array.isArray(recipe.ratings)) recipe.ratings = [];

      recipe.comments = recipe.comments.map((c) => ({
        userKey: c.userKey || c.user || "Guest",
        userName: c.userName || c.user || "Guest",
        text: c.text,
        likes: Array.isArray(c.likes) ? c.likes : [],
        replies: Array.isArray(c.replies) ? c.replies : [],
        _id: c._id,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      }));

      await recipe.save({ validateBeforeSave: false });
    }

    res.json({ message: "Old recipe data fixed successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* GET ALL */
router.get("/", async (req, res) => {
  try {
    const recipes = await Recipe.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.json(recipes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* GET SINGLE */
router.get("/:id", async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id).populate(
      "user",
      "name email"
    );

    if (!recipe) return res.status(404).json({ message: "Recipe not found" });

    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* ADD */
router.post("/", verifyToken, async (req, res) => {
  try {
    const recipe = await Recipe.create({
      title: req.body.title,
      category: req.body.category,
      description: req.body.description,
      image: req.body.image,
      ingredients: req.body.ingredients,
      steps: req.body.steps,
      user: getUserId(req),
      likes: [],
      comments: [],
      ratings: [],
      rating: 0,
    });

    res.status(201).json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* RECIPE LIKE / UNLIKE */
router.put("/:id/like", async (req, res) => {
  try {
    const { userKey } = req.body;

    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });

    if (!Array.isArray(recipe.likes)) recipe.likes = [];

    if (recipe.likes.includes(userKey)) {
      recipe.likes = recipe.likes.filter((id) => id !== userKey);
    } else {
      recipe.likes.push(userKey);
    }

    await recipe.save({ validateBeforeSave: false });
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* RATING */
router.put("/:id/rating", async (req, res) => {
  try {
    const { userKey, rating } = req.body;
    const value = Number(rating);

    if (!value || value < 1 || value > 5) {
      return res.status(400).json({ message: "Rating must be 1 to 5" });
    }

    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });

    if (!Array.isArray(recipe.ratings)) recipe.ratings = [];

    const existing = recipe.ratings.find((r) => r.userKey === userKey);

    if (existing) {
      existing.value = value;
    } else {
      recipe.ratings.push({ userKey, value });
    }

    calculateRating(recipe);

    await recipe.save({ validateBeforeSave: false });
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* ADD COMMENT */
router.post("/:id/comment", async (req, res) => {
  try {
    const { userKey, userName, text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment is required" });
    }

    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });

    recipe.comments.push({
      userKey,
      userName: userName || "Guest",
      text: text.trim(),
      likes: [],
      replies: [],
    });

    await recipe.save({ validateBeforeSave: false });
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* EDIT COMMENT */
router.put("/:id/comment/:commentId", async (req, res) => {
  try {
    const { userKey, text } = req.body;

    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });

    const comment = recipe.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    if (comment.userKey !== userKey) {
      return res.status(403).json({ message: "You can edit only your comment" });
    }

    comment.text = text.trim();

    await recipe.save({ validateBeforeSave: false });
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* DELETE COMMENT */
router.delete("/:id/comment/:commentId", async (req, res) => {
  try {
    const { userKey, role } = req.body;

    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });

    const comment = recipe.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    if (comment.userKey !== userKey && role !== "admin") {
      return res.status(403).json({ message: "Not allowed" });
    }

    recipe.comments.pull(req.params.commentId);

    await recipe.save({ validateBeforeSave: false });
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* LIKE COMMENT */
router.put("/:id/comment/:commentId/like", async (req, res) => {
  try {
    const { userKey } = req.body;

    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });

    const comment = recipe.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    if (!Array.isArray(comment.likes)) comment.likes = [];

    if (comment.likes.includes(userKey)) {
      comment.likes = comment.likes.filter((id) => id !== userKey);
    } else {
      comment.likes.push(userKey);
    }

    await recipe.save({ validateBeforeSave: false });
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* REPLY COMMENT */
router.post("/:id/comment/:commentId/reply", async (req, res) => {
  try {
    const { userKey, userName, text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Reply is required" });
    }

    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });

    const comment = recipe.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    comment.replies.push({
      userKey,
      userName: userName || "Guest",
      text: text.trim(),
    });

    await recipe.save({ validateBeforeSave: false });
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* UPDATE RECIPE */
router.put("/:id", verifyToken, async (req, res) => {
  try {
    const oldRecipe = await Recipe.findById(req.params.id);
    if (!oldRecipe) return res.status(404).json({ message: "Recipe not found" });

    const loggedInUserId = getUserId(req);
    const isAdmin = req.user.role === "admin";
    const isOwner =
      oldRecipe.user && oldRecipe.user.toString() === loggedInUserId.toString();

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Only owner or admin can edit" });
    }

    const recipe = await Recipe.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* DELETE RECIPE */
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });

    const loggedInUserId = getUserId(req);
    const isAdmin = req.user.role === "admin";
    const isOwner =
      recipe.user && recipe.user.toString() === loggedInUserId.toString();

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Only owner or admin can delete" });
    }

    await Recipe.findByIdAndDelete(req.params.id);
    res.json({ message: "Recipe deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;