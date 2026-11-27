import { Router } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import connection from "../db/index.ts";
import { JWT_SECRET, type AuthUser } from "../middlewares/authMiddleware.ts";
import {
  loginValidation,
  registerValidation,
} from "../validations/authValidation.ts";

const router = Router();

export async function register(req: any, res: any) {
  try {
    const validatedData = registerValidation.safeParse(req.body ?? {});

    if (!validatedData.success) {
      return res.status(400).json({
        success: false,
        message: validatedData.error.issues[0].message,
      });
    }

    const { username, email, password, role } = validatedData.data;
    const assignedRole = role || "kasir";
    const avatarUrl = req.file ? req.file.path : null;

    const [existingUsers]: any = await connection.execute(
      "select id_user from users where email = ? or username = ?",
      [email, username],
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Username atau Email sudah terdaftar!",
      });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const [result]: any = await connection.execute(
      "insert into users (username, email, password, role, avatar) values (?, ?, ?, ?, ?)",
      [username, email, hashedPassword, assignedRole, avatarUrl],
    );

    const newUser: AuthUser = {
      id_user: result.insertId,
      username,
      email,
      role: assignedRole,
    };

    res.status(201).json({
      success: true,
      message: "Registrasi berhasil!",
      token: jwt.sign(newUser, JWT_SECRET || "super-duper-secret-frfr", {
        expiresIn: "1d",
      }),
      data: { ...newUser, avatar: avatarUrl },
    });
  } catch (error) {
    console.error("Register Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
}

export async function login(req: any, res: any) {
  try {
    const validatedData = loginValidation.safeParse(req.body ?? {});

    if (!validatedData.success) {
      return res.status(400).json({
        success: false,
        message: validatedData.error.issues[0].message,
      });
    }

    const { email, password } = validatedData.data;

    const [users]: any = await connection.execute(
      "select * from users where email = ?",
      [email],
    );

    if (users.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Email atau password salah!",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, users[0].password);

    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: "Email atau password salah!",
      });
    }

    const payload: AuthUser = {
      id_user: users[0].id_user,
      username: users[0].username,
      email: users[0].email,
      role: users[0].role,
    };

    res.status(200).json({
      success: true,
      message: "Login berhasil!",
      token: jwt.sign(payload, JWT_SECRET || "super-duper-secret-frfr", {
        expiresIn: "1d",
      }),
      data: { ...payload, avatar: users[0].avatar },
    });
  } catch (error) {
    console.error("Login Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
}

export async function profile(req: any, res: any) {
  try {
    const [users]: any = await connection.execute(
      "select id_user, username, email, role, avatar, created_at from users where id_user = ?",
      [req.user!.id_user],
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan!",
      });
    }

    res.status(200).json({
      success: true,
      message: "User yang sedang login berhasil di-fetch!",
      data: users[0],
    });
  } catch (error) {
    console.error("Profile Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
}

export default router;
