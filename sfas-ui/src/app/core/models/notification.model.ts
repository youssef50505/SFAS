export interface Notification {
  id: string;
  message: string;
  type: 'BILL' | 'FUND' | 'REPORT';
  entityId: string;
  isRead: boolean;
  createdAt: string;
}
