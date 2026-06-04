import { count, error } from 'console';
import Document from '../models/Document.js';
import Flashcard from '../models/Flashcard.js';
import Quiz from '../models/Quiz.js';
import { extractTextFromPDF } from  '../utlis/pdfParser.js';
import { chunkText } from '../utlis/textChunker.js';
import fs from 'fs/promises';
import mongoose from 'mongoose';
import { stat } from 'fs';


//@desc Uploade PDF document
//@route  POST/api/document/upload
//@access Private

export const uploadDocument = async (req, res, next) => {
    try{
        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'please upload a PDF file',
                statusCode: 400
            });
        }
        const { title } = req.body;

        if (!title) {
            //delete uploaded file if no title prvided
            await fs.unlink(req.file.path);
            return res.status(400).json({
                success:false,
                error: 'please provide a document title',
                statusCode: 400
            });
        }
        // construct the url for the uploaded file
        const baseUrl = `http://localhost:${process.env.PORT || 8000}`;
        const fileUrl = `${baseUrl}/uploads/documents/${req.file.filename}`;

        //create document record
        const document = await Document.create({
            userId: req.user._id,
            title,
            fileName: req.file.originalname,
            filepath: fileUrl, //stores the url insted of the local path
            fileSize: req.file.size,
            status: 'processing'
        });
        //process pdf in background (in prodection, use a queue like bull)
        processPDF(document._id, req.file.path).catch(err => {
            console.error('PDF processing error:',err);
        });

        res.status(201).json({
            success: true,
            data: document,
            message: 'document uploaded succefully. processing in process....'
        });
    }catch (error) {
        //clean up file on error
        if(req.file) {
            await fs.unlink(req.file.path).catch(() => {});
        }
        next(error);
    }
};

//helper function  to process pdf
 const processPDF = async (documentId, filePath) => {
    try {
        const { text } = await extractTextFromPDF(filePath);

        //create chunk
        const chunks = chunkText(text,500,50);
        //update document
        await Document.findByIdAndUpdate(documentId, {
            extractText: text,
            chunks: chunks,
            status: 'ready'
        });
        console.log(`Document ${documentId} processed succefully`);
    } catch (error) {
        console.error(`error processing document ${documentId}:`,error);

        await Document.findByIdAndUpdate(documentId, {
            status: 'failed'
        });
    }
};


//@desc get all user documents
//@route get /api/documents
//@access private

export const getDocuments = async (req, res, next) => {
try{
    const documents = await Document.aggregate([
        {
            $match: { userId: new mongoose.Types.ObjectId(req.user._id) }
        },
        {
            $lookup: {
                from: 'flashcards',
                localField:'_id',
                foreignField: 'documentId',
                as: 'flashcardSets'
            }
        },
        {
          $lookup: {
                from: 'quizzes',
                localField:'_id',
                foreignField: 'documentId',
                as: 'quizzes'
            }  
        },
        {
            $addFields: {
                flashcardCount: {$size: '$flashcardSets'},
                quizCount: {$size: '$quizzes'}
            }
        },
        {
            $project: {
                extractedText: 0,
                chynks: 0,
                flashcardSets: 0,
                quizzes: 0
            }
        },
        {
           $sort: { uploadDate: -1 }
        }
    ]);

    res.status(200).json({
        success: true,
        count: documents.length,
        data: documents
    });

    }catch (error) {
        next(error);
    }
};



//@desc get single document with chunks
//@route get /api/documents/:id
//@access private

export const getDocument = async (req, res, next) => {
    try{
        const document = await Document.findOne({
            _id: req.params.id,
            userId: req.user._id
        });
        if (!document) {
            return res.status(404).json({
                success: false,
                error: 'Document not found',
                statusCode: 404
            });
         }
         // get counts of associated flashcardds anf quizes
         const flashcardCount = await Flashcard.countDocuments({ documentId: document._id, userId: req.user._id });
         const quizCount = await Quiz.countDocuments({ documentId: document._id, userId: req.user._id });

         //update last accessed
         document.lastAccessed = Date.now();
         await document.save();

         //combine document data eith counts
         const documentData = document.toObject();
         documentData.flashcardCount = flashcardCount;
         documentData.quizCount = quizCount;

         res.status(200).json({
            success: true,
            data: documentData
         });
        }catch (error) {
       next(error); 
    }
};



//@desc delete document
//@route delete /api/documents/:id
//@access private

export const deleteDocument = async (req, res, next) => {
    try{
        const document = await Document.findOne({
            _id: req.params.id,
            userId: req.user._id
        });
    
    if (!document) {
        return res.status(404).json({
            success:false,
            error:'Document not Found',
            statusCode: 404
        });
    }
    // delete file from filesystem
    await fs.unlink(document.filepath).catch(() => {});

    //delete document
    await document.deleteOne();

    res.status(200).json ({
        success: true,
        message: 'Document deleted successfully'
    });

    }catch (error) {
        next(error);
    }
};



//@desc update document
//@route put /api/documents/:id
//@access private


