import { Timestamp } from 'firebase/firestore';

export interface Student {
  id: string;
  name: string;
  class: string;
  section: string;
  rollNumber: string;
  accountNumber: string;
  savingsBalance: number;
  currentBalance: number;
  dailyWithdrawLimit: number;
  createdAt: Timestamp;
}

export interface Transaction {
  id: string;
  studentId: string;
  type: 'deposit' | 'withdraw';
  accountType: 'savings' | 'current';
  amount: number;
  date: Timestamp;
  remainingBalance: number;
  description?: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
  }
}
