import { Router } from 'express';
import adminAuth from '../middlewares/admin-auth.middleware';
import {
    uploadDoc,
    listDocs,
    deleteDoc,
    searchDocs,
    getStats,
} from '../controllers/knowledge.controller';

const router = Router();

router.use(adminAuth);

router.post('/upload', ...uploadDoc);   // ✅ FIXED
router.get('/list', listDocs);
router.delete('/:docId', deleteDoc);
router.get('/search', searchDocs);
router.get('/stats', getStats);

export default router;