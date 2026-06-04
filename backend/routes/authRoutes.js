import express from 'express';
import { body } from 'express-validator';
import {
    register,
    login,
    getProfile,
    updateProfile,
    changePassword
} from '../controllers/authController.js';
import protect from '../middleware/auth.js';

const router = express.Router();


// router.get('/test', (req, res) => {
//   res.json({ success: true, message: 'Auth route works' });
// });


//valodation middleware

const registerValidation= [
    body('username')
    .trim()
    .isLength({min: 3})
    .withMessage('Username must be at least 3 characters'),
 body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('please provide a valid email'),
 body('password')
  .isLength({ min: 6})
  .withMessage('password must be at least 6 characters')

];

const loginValidation =[
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('please provide a valid email'),
    body('password')
        .notEmpty()
        .withMessage('password is required')
]

//public routes
router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);

//protected routees

router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.post('/change-password', protect, changePassword);

export default router;