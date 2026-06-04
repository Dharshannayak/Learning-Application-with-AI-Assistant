import Document from '../models/Document.js';
import Flashcard from '../models/Flashcard.js';
import Quiz from '../models/Quiz.js';
import ChatHistory from '../models/ChatHistoy.js';
import * as geminiService from '../utlis/geminiService.js';
import { findRelevantChunks } from '../utlis/textChunker.js'

//@desc geneeratee flshcard from document
//@route Post /api/ai/generate-flashcards
//@access Private
export const generateFlashcards = async (req, res, next) => {
    try{
        const { documentId, count = 10 } = req.body;

        if (!documentId) {
            return res.status(400).json({
                success: false,
                error: 'Please provide document',
                statusCode:400
            });
        }

        const document = await Document.findOne({
            _id: documentId,
            userId:req.user._id,
            status:'ready'
        });
        
        if (!document) {
            return res.status(404).json({
                success:false,
                error:'Document not found or not ready',
                statusCode:404
            });
        }

    // generate flashcards using gemini
    const cards = await geminiService.generateFlashcards(
        document.extractText,
        parseInt(count)
    );

    //save to database
    const flashcardSet = await Flashcard.create({
        userId: req.user._id,
        documentId: document._id,
        cards: cards.map(card => ({
            question: card.question,
            answer:card.answer,
            difficulty:card.difficulty,
            reviewCount: 0,
            isStarred: false
        }))
    });

    res.status(201).json({
        success:true,
        data: flashcardSet,
        message:'Flashcards generated successfully'
    });
    } catch (error) {
        next(error);
    }
};

//@desc geneeratee quiz from document
//@route Post /api/ai/generate-quiz
//@access Private
export const generateQuiz = async (req, res, next) => {
    try{
        const { documentId, numQuestions = 5, title } = req.body;

        if(!documentId) {
            return res.status(400).json({
                success: false,
                error: 'please provide  ',
                statusCode: 400
            });             
        }
        
        const document = await Document.findOne ({
            _id: documentId,
            userId: req.user._id,
            status: 'ready'
        });

        if (!document) {
            return res.status(404).json({
                success:false,
                error: 'Document not found or not ready',
                statusCode: 404
            });
        }

        //generate quiz useeing gemini
        const questions = await geminiService.generateQuiz(
            document.extractText,
            parseInt(numQuestions)
        );

        //save to database
        const quiz = await Quiz.create({
            userId:req.user._id,
            documentId:document._id,
            title: title || `${document.title} - Quiz`,
            questions: questions,
            totalQuestions: questions.length,
            userAnswers: [],
            score: 0
        });

        res.status(201).json({
            success:true,
            data:quiz,
            message: 'Quiz generated successfully'
        });
    } catch (error) {
        next(error);
    }
};

//@desc geneeratee summary from document
//@route Post /api/ai/generate-summary
//@access Private
export const generateSummary = async (req, res, next) => {
    try{
        const { documentId } = req.body;

     if(!documentId) {
            return res.status(400).json({
                success: false,
                error: 'please provide documentId',
                statusCode: 400
            });
        }
        
        const document = await Document.findOne ({
            _id: documentId,
            userId: req.user._id,
            status: 'ready'
        });

        if (!document) {
            return res.status(404).json({
                success:false,
                error: 'Document not found or not ready',
                statusCode: 404
            });
        }

        // generate summary useing gemini
        const summary = await geminiService.generateSummary(document.extractText);

        res.status(200).json({
            success: true,
            data: {
                documentId: document._id,
                title: document.title,
                summary
            },
            message: 'Summary generated successfully'
        });
    } catch (error) {
        next(error);
    }
};

//@desc chat eith documnet
//@route Post /api/ai/chat
//@access Private
export const chat = async (req, res, next) => {
    try{
        const { documentId, question } = req.body;

     if( !documentId || !question ) {
            return res.status(400).json({
                success: false,
                error: 'please provide documentId and question',
                statusCode: 400
            });
        }

        const document = await Document.findOne ({
            _id: documentId,
            userId: req.user._id,
            status: 'ready'
        });

         if (!document) {
            return res.status(404).json({
                success:false,
                error: 'Document not found or not ready',
                statusCode: 404
            });
        }

        //find relevant chunks
        const relevantChunks = findRelevantChunks(document.chunks, question, 3);
        const chunkIndices = relevantChunks.map(c => c.chunkIndex);

        //get or create chat history
        let chatHistory = await ChatHistory.findOne({
            userId: req.user._id,
            documentId: document._id
        });

        if (!chatHistory) {
            chatHistory = await ChatHistory.create({
                userId: req.user._id,
                documentId: document._id,
                message: []
            });
        }

        //generate response useing Gemini
        const answer = await geminiService.chatWithContext(question, relevantChunks);

        //save conversion
        chatHistory.message.push(
            {
                role: 'user',
                content:question,
                timestamp: new Date(),
                relevantChunks: []
            },
            {
                role: 'assistant',
                content: answer,
                timestamp: new Date(),
                relevantChunks: chunkIndices
            }
        );
        await chatHistory.save();

        res.status(200).json({
            success: true,
            data: {
                question,
                answer,
                relevantChunks: chunkIndices,
                chatHistoryId: chatHistory._id
            },
            message: 'Response generated succefully'
        });
    } catch (error) {
        next(error);
    }
};

//@desc explain concept from document
//@route Post /api/ai/explain-concept
export const explainConcept = async (req, res, next) => {
    try{
        const { documentId, concept } = req.body;

        if( !documentId || !concept ) {
            return res.status(400).json({
                success: false,
                error: 'please provide documentId and concept',
                statusCode: 400
            });
        }
        const document = await Document.findOne ({
            _id: documentId,
            userId: req.user._id,
            status: 'ready'
        });

         if (!document) {
            return res.status(404).json({
                success:false,
                error: 'Document not found or not ready',
                statusCode: 404
            });
        }

        // find revevant chunks for the concept
        const relevantChunks =  findRelevantChunks(document.chunks, concept, 3);
        const context = relevantChunks.map(c => c.content).join('\n\n');

        //generate explation useing gemini
        const explanation = await geminiService.explainConcept(concept, context);

        res.status(200).json({
            success: true,
            data:{
                concept,
                explanation,
                relevantChunks: relevantChunks.map(c => c.chunkIndex)
            },
            message: 'Explanation generated successfully'
        });
    } catch (error) {
        next(error);
    }
};

//@desc chat history from document
//@route Post /api/ai//chat=history/:documentId
//@access Private
export const getChatHistory = async (req, res, next) => {
    try{
        const {documentId } = req.params;
        
        if (!documentId) {
            return res.status(400).json({
                success:false,
                error: 'please provide a documentId',
                statusCode: 400
            });
        }

        const chatHistory = await ChatHistory.findOne({
            userId: req.user._id,
            documentId: documentId
        }).select('message');     //only retrives the message array

        if(!chatHistory) {
            return res.status(200).json({
                success:true,
                data:[],   //return an empty array if no chat history found
                message:'no chat history foound for this ddocument'
            });
        }

        res.status(200).json({
            success: true,
            data: chatHistory.message,
            message: 'chat history retrieved succcessfully'
        });
    } catch (error) {
        next(error);
    }
};


