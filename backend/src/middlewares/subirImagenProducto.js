const multer = require('multer');

const firmasImagenes = {
    'image/jpeg': (buffer) =>
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff,
    'image/png': (buffer) =>
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
        ),
    'image/webp': (buffer) =>
        buffer.length >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP'
};

const procesarImagen = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },
    fileFilter: (req, file, callback) => {
        if (!firmasImagenes[file.mimetype]) {
            return callback(new Error('La imagen debe ser JPG, PNG o WebP.'));
        }

        callback(null, true);
    }
}).single('imagen');

const subirImagenProducto = (req, res, next) => {
    procesarImagen(req, res, (error) => {
        if (error) {
            const mensaje = error.code === 'LIMIT_FILE_SIZE'
                ? 'La imagen no puede superar los 5 MB.'
                : error.message;

            return res.status(400).json({ mensaje });
        }

        if (
            req.file &&
            !firmasImagenes[req.file.mimetype](req.file.buffer)
        ) {
            return res.status(400).json({
                mensaje: 'El archivo no contiene una imagen JPG, PNG o WebP válida.'
            });
        }

        next();
    });
};

module.exports = subirImagenProducto;
