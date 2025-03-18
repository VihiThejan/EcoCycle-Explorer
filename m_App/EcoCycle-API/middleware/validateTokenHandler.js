import expressAsyncHandler from "express-async-handler";
import jwt from "jsonwebtoken";

const validateToken = expressAsyncHandler(async (req, res, next) => {
  try {
    let token;
    let authHeader = req.headers.Authorization || req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer")) {
      return res.status(401).json({ 
        message: "Authorization header missing or invalid format", 
        valid: false 
      });
    }

    token = authHeader.split(" ")[1];
    
    if (!token) {
      return res.status(401).json({ 
        message: "Token is missing", 
        valid: false 
      });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(401).json({ 
          message: "Invalid token", 
          valid: false 
        });
      }
      
      req.user = decoded;
      next();
    });
  } catch (error) {
    console.error('Token validation error:', error);
    return res.status(500).json({ 
      message: "Server error during token validation", 
      valid: false 
    });
  }
});

export default validateToken;
