import express from 'express';
import {
    getQuizzes,
    getQuizById,
    submitQuiz,
    getQuizResult,
    deleteQuiz
} from '../controllers/quizcontroller.js';
import protect from '../middleware/auth.js';

const router = express.Router();

//all routs are protected
router.use(protect);

router.get('/:documentId', getQuizzes);
router.get('/quiz/:id', getQuizById);
router.post('/:id/submit', submitQuiz);
router.get('/:id/results', getQuizResult);
router.delete('/:id', deleteQuiz);

export default router;