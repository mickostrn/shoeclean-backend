import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: (req: any, file: Express.Multer.File) => ({
    folder: file.fieldname === "avatar" ? "shoeclean_avatars" : "shoeclean_shoes",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
  }),
} as any);

export const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(
        Object.assign(new Error("File harus berupa gambar!"), {
          http_code: 400,
        }),
      );
    }
  },
});
