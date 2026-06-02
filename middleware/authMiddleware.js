const jwt = require("jsonwebtoken");

const auth = (req, res, next) => {
  try {
    const authHeader =
      req.headers.authorization;

    console.log("HEADER:", authHeader);

    if (!authHeader) {
      return res.status(401).json({
        message: "No token"
      });
    }

    let token = "";

    if (authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    } else {
      token = authHeader;
    }

    const decoded = jwt.verify(
      token.trim(),
      process.env.JWT_SECRET
    );

    req.user = decoded;

    next();

  } catch (error) {
    console.log("JWT ERROR:", error.message);

    return res.status(401).json({
      message: "Invalid token"
    });
  }
};

module.exports = auth;