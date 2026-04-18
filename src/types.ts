export type Screen = 'chats' | 'contacts' | 'settings' | 'thread' | 'add-contact';

export interface Message {
  id: string;
  text: string;
  senderId: string;
  timestamp: string;
  status?: 'sent' | 'delivered' | 'read';
}

export interface Chat {
  id: string;
  participantName: string;
  avatarUrl?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount?: number;
  lastMessageStatus?: 'sent' | 'delivered' | 'read';
  isActive?: boolean;
}

export interface Contact {
  id: string;
  name: string;
  username?: string;
  email?: string;
  avatarUrl?: string;
  initials?: string;
  status?: string;
  isOnline?: boolean;
}

export interface ConnectionRequest {
  id: string;
  fromId: string;
  toId: string;
  status: 'pending' | 'accepted' | 'ignored';
  createdAt: any;
  senderInfo?: {
    name: string;
    username: string;
    avatarUrl: string;
  };
}
