import express from 'express';
import ChatMessage from '../models/ChatMessage.js';

const router = express.Router();

// Get chat history for a room
router.get('/api/chat/:roomId', async (req, res) => {
  const { roomId } = req.params;
  try {
    const messages = await ChatMessage.find({ roomId }).sort({ createdAt: 1 });
    res.json({ success: true, messages });
  } catch (error) {
    console.error('Chat GET error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch chat messages' });
  }
});

// Post a new message
router.post('/api/chat/:roomId', async (req, res) => {
  const { roomId } = req.params;
  const { senderId, senderName, message } = req.body;
  if (!senderName || !message) {
    return res.status(400).json({ success: false, error: 'Missing senderName or message' });
  }
  try {
    const chatMessage = await ChatMessage.create({ roomId, senderId, senderName, message });
    // Emit to all connected clients
    const io = req.app.get('io');
    if (io) {
      io.to(roomId).emit('chatMessage', chatMessage);
    }
    res.json({ success: true, chatMessage });
  } catch (error) {
    console.error('Chat POST error:', error);
    res.status(500).json({ success: false, error: 'Failed to save chat message' });
  }
});

export default router;
