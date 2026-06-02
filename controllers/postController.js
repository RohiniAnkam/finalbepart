const Post = require("../models/Post");

/* ================= CREATE POST ================= */
exports.createPost = async (req, res) => {
  try {
    const { caption, image } = req.body;

    if (!caption) {
      return res.status(400).json({ message: "Caption is required" });
    }

    const newPost = await Post.create({
      user: req.user.id,
      caption,
      image: image || "",
      likes: [],
      comments: [],
    });

    const populatedPost = await Post.findById(newPost._id)
      .populate("user", "name email profileImage role")
      .populate("comments.user", "name profileImage");

    res.status(201).json(populatedPost);
  } catch (error) {
    console.log("Create post error:", error);
    res.status(500).json({ message: error.message });
  }
};

/* ================= GET ALL POSTS ================= */
exports.getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("user", "name email profileImage role")
      .populate("comments.user", "name profileImage")
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    console.log("Get all posts error:", error);
    res.status(500).json({ message: error.message });
  }
};

/* ================= GET USER POSTS ================= */
exports.getUserPosts = async (req, res) => {
  try {
    const posts = await Post.find({
      $or: [
        { user: req.params.userId },
        { userId: req.params.userId },
      ],
    })
      .populate("user", "name email profileImage role")
      .populate("comments.user", "name profileImage")
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    console.log("Get user posts error:", error);
    res.status(500).json({ message: error.message });
  }
};

/* ================= USER PROFILE STATS ================= */
exports.getUserProfileData = async (req, res) => {
  try {
    const posts = await Post.find({
      $or: [
        { user: req.params.userId },
        { userId: req.params.userId },
      ],
    })
      .populate("user", "name email profileImage role")
      .populate("comments.user", "name profileImage")
      .sort({ createdAt: -1 });

    const totalRecipes = posts.length;

    const totalLikes = posts.reduce((sum, post) => {
      return sum + (post.likes?.length || 0);
    }, 0);

    const totalComments = posts.reduce((sum, post) => {
      return sum + (post.comments?.length || 0);
    }, 0);

    res.json({
      totalRecipes,
      totalLikes,
      totalComments,
      posts,
    });
  } catch (error) {
    console.log("Profile stats error:", error);
    res.status(500).json({ message: error.message });
  }
};

/* ================= LIKE POST ================= */
exports.likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const userId = req.user.id;

    const alreadyLiked = post.likes.some(
      (id) => id.toString() === userId
    );

    if (alreadyLiked) {
      post.likes = post.likes.filter(
        (id) => id.toString() !== userId
      );
    } else {
      post.likes.push(userId);
    }

    await post.save();

    const updatedPost = await Post.findById(post._id)
      .populate("user", "name email profileImage role")
      .populate("comments.user", "name profileImage");

    res.json(updatedPost);
  } catch (error) {
    console.log("Like post error:", error);
    res.status(500).json({ message: error.message });
  }
};

/* ================= COMMENT POST ================= */
exports.commentPost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (!req.body.text) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    post.comments.push({
      user: req.user.id,
      text: req.body.text,
      likes: [],
    });

    await post.save();

    const updatedPost = await Post.findById(post._id)
      .populate("user", "name email profileImage role")
      .populate("comments.user", "name profileImage");

    res.json(updatedPost);
  } catch (error) {
    console.log("Comment post error:", error);
    res.status(500).json({ message: error.message });
  }
};

/* ================= DELETE POST ================= */
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const isOwner =
      post.user?.toString() === req.user.id ||
      post.userId?.toString() === req.user.id;

    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Not allowed" });
    }

    await post.deleteOne();

    res.json({ message: "Post deleted successfully" });
  } catch (error) {
    console.log("Delete post error:", error);
    res.status(500).json({ message: error.message });
  }
};

/* ================= DELETE COMMENT ================= */
exports.deleteComment = async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comment = post.comments.id(req.params.commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const isOwner = comment.user.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Not allowed" });
    }

    comment.deleteOne();
    await post.save();

    res.json({ message: "Comment deleted successfully" });
  } catch (error) {
    console.log("Delete comment error:", error);
    res.status(500).json({ message: error.message });
  }
};

/* ================= LIKE COMMENT ================= */
exports.likeComment = async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comment = post.comments.id(req.params.commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const userId = req.user.id;

    const alreadyLiked = comment.likes.some(
      (id) => id.toString() === userId
    );

    if (alreadyLiked) {
      comment.likes = comment.likes.filter(
        (id) => id.toString() !== userId
      );
    } else {
      comment.likes.push(userId);
    }

    await post.save();

    const updatedPost = await Post.findById(post._id)
      .populate("user", "name email profileImage role")
      .populate("comments.user", "name profileImage");

    res.json(updatedPost);
  } catch (error) {
    console.log("Like comment error:", error);
    res.status(500).json({ message: error.message });
  }
};