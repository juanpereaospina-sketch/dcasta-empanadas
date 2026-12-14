const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const pool = require('./config/database');
const productoRoutes = require('./routes/productoRoutes');
const clienteRoutes = require('./routes/clienteRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use('/api', productoRoutes);
app.use('/api', clienteRoutes);
app.use('/api', adminRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
    res.json({
        mensaje: "Bienvenido a la API de D'Casta Empanadas",
        estado: "Servidor funcionando correctamente"
    });
});

// Ruta para probar la conexión con Neon
app.get('/db-test', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT NOW()');

        res.json({
            mensaje: 'Conexión con Neon exitosa',
            fecha: resultado.rows[0].now
        });

    } catch (error) {
        console.error('Error de conexión:', error.message);

        res.status(500).json({
            mensaje: 'Error al conectar con la base de datos'
        });
    }
});

// Puerto del servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
