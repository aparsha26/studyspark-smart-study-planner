import express from "express";
import { signup, login, refresh, logout } from "../controllers/authController.js";

const router = express.Router();

// Signup API
router.post("/signup", signup);

// Login API
router.post("/login", login);

// Refresh Access Token API
router.post("/refresh", refresh);

// Logout API (revoke refresh token)
router.post("/logout", logout);

export default router;
