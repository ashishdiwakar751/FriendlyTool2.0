import { Router } from 'express';
import { summarizeRouter } from '../../modules/pdf/ai/summarize/summarize.route.js';
import { translateRouter } from '../../modules/pdf/ai/translate/translate.route.js';
import { chatRouter } from '../../modules/pdf/ai/chat/chat.route.js';
import { explainRouter } from '../../modules/pdf/ai/explain/explain.route.js';
import { notesRouter } from '../../modules/pdf/ai/notes/notes.route.js';
import { quizRouter } from '../../modules/pdf/ai/quiz/quiz.route.js';

const aiRouter = Router();

aiRouter.use('/summarize', summarizeRouter);
aiRouter.use('/translate', translateRouter);
aiRouter.use('/chat', chatRouter);
aiRouter.use('/explain', explainRouter);
aiRouter.use('/notes', notesRouter);
aiRouter.use('/quiz', quizRouter);

export { aiRouter };
export default aiRouter;
