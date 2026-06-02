const mongoose = require("mongoose");

const replySchema = new mongoose.Schema(
  {
    userKey: String,
    userName: {
      type: String,
      default: "Guest",
    },
    text: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const commentSchema = new mongoose.Schema(
  {
    userKey: String,
    userName: {
      type: String,
      default: "Guest",
    },
    text: {
      type: String,
      required: true,
    },
    likes: [
      {
        type: String,
      },
    ],
    replies: [replySchema],
  },
  { timestamps: true }
);

const ratingSchema = new mongoose.Schema(
  {
    userKey: String,
    value: {
      type: Number,
      min: 1,
      max: 5,
    },
  },
  { _id: false }
);

const recipeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    category: String,
    description: String,
    image: String,
    ingredients: String,
    steps: String,

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    likes: [
      {
        type: String,
      },
    ],

    comments: [commentSchema],

    ratings: [ratingSchema],

    rating: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Recipe", recipeSchema);