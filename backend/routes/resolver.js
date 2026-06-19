const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const resolverController = require('../controllers/resolverController');

const router = express.Router();

router.post('/', authMiddleware, resolverController.resolverProblema);
router.get('/ejemplos', resolverController.cargarEjemplos);

module.exports = router;
