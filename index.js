const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");

const connectDB = require("./config/db");
const User = require("./models/User");

const authRoutes = require("./routes/authRoutes");
const recipeRoutes = require("./routes/recipeRoutes");
const postRoutes = require("./routes/postRoutes");
const profileRoutes = require("./routes/profileRoutes");

dotenv.config();

const app = express();


connectDB();


app.use(cors());
app.use(express.json());


app.use("/uploads", express.static("uploads"));


app.get("/", (req, res) => {
  res.send("RecipeNest API Running...");
});

app.use("/api/auth", authRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/profile", profileRoutes);


const createAdmin = async () => {
  try {
    const admin = await User.findOne({
      email: "admin@gmail.com",
    });

    if (!admin) {
      const hash = await bcrypt.hash(
        "admin123",
        10
      );

      await User.create({
        name: "Admin",
        email: "admin@gmail.com",
        password: hash,
        role: "admin",
      });

      console.log("Admin Created");
    }
  } catch (error) {
    console.log(error.message);
  }
};

createAdmin();


const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `Server running on PORT ${PORT}`
  );
});