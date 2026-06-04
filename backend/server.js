import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import errorHandler from './middleware/errorhandler.js';


import authRoutes from './routes/authRoutes.js';             //auth
import documentRoutes from './routes/documentRoutes.js';    //documents
import flashcardRoutes from './routes/flashcardRoutes.js';    //flashcard
import aiRoutes from './routes/aiRoutes.js';    //ai
import quizRoutes from './routes/quizRoutes.js';           //quiz routes
import progressRoutes from './routes/progressRoutes.js';

//console.log("JWT_SECRET:", process.env.JWT_SECRET);

//ES6 module_ditname alternative

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//Intialize express app

const app = express();

//connect to Mangodb

connectDB();

//Middleware to handle CORS

app.use(
    cors({
        origin:"*",
        methods: ["GET","POST","PUT","DELETE"],
        allowedHeaders:["Content-Type","Authorization"],
        credentials: true,
    })
);

app.use(express.json());
app.use(express.urlencoded({extended: true}));


//static folder for uploades

app.use('/uploads', express.static(path.join(__dirname,'uploads')));

//routes

app.use('/api/auth', authRoutes)                       //authontication api
app.use('/api/documents', documentRoutes)             //documents api
app.use('/api/flashcards', flashcardRoutes)             //flashcard api
app.use('/api/ai', aiRoutes)  
app.use('/api/quizzes', quizRoutes)                          
app.use('/api/progress',progressRoutes)


app.use(errorHandler);

//404 handler

app.use((req, res) => {
    res.status(404).json({
        success:false,
        error: 'Route not found',
        statusCode:404
    });
});


//start server

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

process.on('unhandledRejection', (err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
});