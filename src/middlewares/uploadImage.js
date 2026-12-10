import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";
import sharp from "sharp";

const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: { fileSize: 1024 * 1024 * 5 }, // 5MB
}).single("image");

const handleImage = (required) => (req, res, next) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];

    upload(req, res, async (err) => {
        try {
            if (err) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return res.status(400)
                        .json({ message: ['El tamaño del archivo excede el límite permitido de 5MB.'] });
                }
                return res.status(400).json({ message: ['Error al subir imagen'] });
            }
            if (!req.file) {
                if (!required) return next(); 
                return res.status(400).json({ message: ['No se ha proporcionado ninguna imagen.'] });
            }

            const realType = await fileTypeFromBuffer(req.file.buffer);

            if (!realType || !allowedMimes.includes(realType.mime)) {
                return res.status(400)
                    .json({ message: ['Formato de imagen no permitido. Solo se permiten archivos JPG, JPEG, PNG y WEBP.'] });
            }

            const cleanImage = await sharp(req.file.buffer,{limitInputPixels: 4096*4096}).rotate().toBuffer();
            req.cleanImage = "data:" + realType.mime + ";base64," + cleanImage.toString('base64');
            next();
        } catch (error) {
            console.log("Error al procesar la imagen:", error);
            return res.status(400).json({ message: ['No se pudo procesar la imagen. Verifica que el archivo sea válido.'] });
        }
    });
};

export const receiveImage = handleImage(true);
export const receiveImageOptional = handleImage(false);

export const uploadToCloudinary = async (req, res, next) => {
    if (!req.cleanImage) return next();
    try {
        const uploadResponse = await cloudinary.uploader.upload(req.cleanImage,{
            resource_type: "image",
            allowed_formats:['jpg','jpeg','png','webp'],
        });
        req.image = uploadResponse.secure_url;
        next();
    } catch (error) {
        console.log("Error Cloudinary:", error);
        return res.status(500).json({ message: [error?.message || 'Error al subir la imagen a Cloudinary'] });
    }
};
