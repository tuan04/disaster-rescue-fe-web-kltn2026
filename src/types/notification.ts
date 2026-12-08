export interface NotificationResponse {
  id: string;
  notificationId: string;
  referenceId: string | null;
  type: string;
  title: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}
