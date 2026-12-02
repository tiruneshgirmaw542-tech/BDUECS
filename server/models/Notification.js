import mongoose from 'mongoose';
import { deliverNotification } from '../utils/notificationDelivery.js';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    relatedClearance: { type: mongoose.Schema.Types.ObjectId, ref: 'Clearance', default: null },
    relatedReport: { type: mongoose.Schema.Types.ObjectId, ref: 'Report', default: null },
    link: { type: String, default: '' },
    kind: { type: String, enum: ['success', 'warning', 'error', 'info'], default: 'warning' },
    targetRole: { type: String, default: '' },
    skipExternalDelivery: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.post('save', (notification) => {
  void deliverNotification(notification._id);
});

notificationSchema.post('insertMany', (notifications) => {
  notifications.forEach((notification) => void deliverNotification(notification._id));
});

notificationSchema.post('updateOne', function (result) {
  if (result?.upsertedCount) {
    void this.model.findOne(this.getQuery()).then((notification) => {
      if (notification) void deliverNotification(notification._id);
    });
  }
});

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
