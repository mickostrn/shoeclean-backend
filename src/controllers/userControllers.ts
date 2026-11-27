import type { Request, Response } from "express";
import connection from "../db/index.ts";
import { updateRoleValidation } from "../validations/userValidation.ts";

export async function getUsers(req: Request, res: Response) {
  try {
    const [users] = await connection.query(
      "select id_user, username, email, role, avatar, created_at from users order by created_at desc",
    );
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error("Get Users Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}

export async function updateUserRole(req: Request, res: Response) {
  try {
    const { id } = req.params;

    if (Number(id) === req.user!.id_user) {
      return res.status(400).json({ success: false, message: "Tidak bisa mengubah role akun sendiri!" });
    }

    const validatedData = updateRoleValidation.safeParse(req.body);
    if (!validatedData.success) {
      return res.status(400).json({ success: false, message: validatedData.error.issues[0].message });
    }

    const [result]: any = await connection.execute(
      "update users set role = ? where id_user = ?",
      [validatedData.data.role, id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "User tidak ditemukan!" });
    }

    res.status(200).json({ success: true, message: "Role berhasil diperbarui!" });
  } catch (error) {
    console.error("Update Role Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}

export async function deleteUser(req: Request, res: Response) {
  try {
    const { id } = req.params;

    if (Number(id) === req.user!.id_user) {
      return res.status(400).json({ success: false, message: "Tidak bisa menghapus akun sendiri!" });
    }

    // orders.id_user & order_logs.changed_by pakai ON DELETE SET NULL, jadi riwayat tetap aman
    const [result]: any = await connection.execute("delete from users where id_user = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "User tidak ditemukan!" });
    }

    res.status(200).json({ success: true, message: "Akun berhasil dihapus!" });
  } catch (error) {
    console.error("Delete User Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}
