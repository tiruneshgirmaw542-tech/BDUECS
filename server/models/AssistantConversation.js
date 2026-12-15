import mongoose from 'mongoose';

const assistantMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 8000 },
    source: { type: String, enum: ['user', 'ai', 'database'], required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const assistantConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    messages: { type: [assistantMessageSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('AssistantConversation', assistantConversationSchema);
