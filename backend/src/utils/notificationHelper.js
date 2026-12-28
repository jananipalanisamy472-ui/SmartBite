import Notification from '../models/Notification.js';
import { emitEvent } from '../config/socket.js';

export async function createNotification({
  recipient = null,
  targetRole = 'all',
  title,
  message,
  type = 'system',
  relatedEntityType = '',
  relatedEntityId = '',
}) {
  try {
    const doc = await Notification.create({
      recipient,
      targetRole,
      title,
      message,
      type,
      relatedEntityType,
      relatedEntityId: relatedEntityId ? String(relatedEntityId) : '',
    });

    const rooms = [];
    if (recipient) rooms.push(`user:${recipient}`);
    else if (targetRole && targetRole !== 'all') rooms.push(`role:${targetRole}`);

    emitEvent('notification:new', doc, rooms);
    return doc;
  } catch (err) {
    console.error('[Notification Error]', err.message);
    return null;
  }
}
