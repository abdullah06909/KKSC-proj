import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { 
  User, 
  onAuthStateChanged, 
  signOut, 
  GoogleAuthProvider, 
  signInWithPopup 
} from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  doc, 
  getDocFromServer,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  where,
  getDocs,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Student, Transaction, OperationType, FirestoreErrorInfo } from '../types';
import { format } from 'date-fns';

interface AppContextType {
  user: User | null;
  loading: boolean;
  students: Student[];
  transactions: Transaction[];
  handleLogin: () => Promise<void>;
  handleLogout: () => Promise<void>;
  addStudent: (student: Omit<Student, 'id' | 'createdAt' | 'accountNumber' | 'savingsBalance' | 'currentBalance'>) => Promise<void>;
  updateStudent: (id: string, data: Partial<Student>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  handleTransaction: (
    type: 'deposit' | 'withdraw' | 'edit', 
    amount: number, 
    studentId: string, 
    accountType: 'savings' | 'current',
    note?: string, 
    editingTx?: Transaction
  ) => Promise<void>;
  handleBackup: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes
const MAX_SESSION_DURATION = 3 * 24 * 60 * 60 * 1000; // 3 days

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<Student[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('theme') as 'light' | 'dark') || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleFirestoreError = (error: unknown, operationType: OperationType, path: string | null) => {
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
      },
      operationType,
      path
    }
    console.error('Firestore Error: ', JSON.stringify(errInfo));
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Check for session expiry on auth state change
        const loginTime = localStorage.getItem('loginTimestamp');
        if (loginTime) {
          const elapsed = Date.now() - parseInt(loginTime);
          if (elapsed > MAX_SESSION_DURATION) {
            console.log("Session expired due to duration");
            try {
              await handleLogout();
            } catch (e) {
              console.error("Logout failed", e);
            }
            return;
          }
        } else {
          // If user is logged in but no timestamp (e.g. from before this feature), set it
          localStorage.setItem('loginTimestamp', Date.now().toString());
        }
      }
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Inactivity session management
  useEffect(() => {
    if (!user) return;

    const updateActivity = () => {
      localStorage.setItem('lastActivity', Date.now().toString());
    };

    const checkInactivity = async () => {
      const lastActivity = localStorage.getItem('lastActivity');
      if (lastActivity) {
        const elapsed = Date.now() - parseInt(lastActivity);
        if (elapsed > INACTIVITY_TIMEOUT) {
          console.log("Logging out due to inactivity");
          try {
            await handleLogout();
          } catch (e) {
            console.error("Inactivity logout failed", e);
          }
        }
      }
    };

    // Events to track activity
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'mousemove'];
    events.forEach(event => window.addEventListener(event, updateActivity));

    // Initial activity mark
    updateActivity();

    // Check inactivity every minute
    const interval = setInterval(checkInactivity, 60000);

    return () => {
      events.forEach(event => window.removeEventListener(event, updateActivity));
      clearInterval(interval);
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      setStudents([]);
      setTransactions([]);
      return;
    }

    // Only fetch students and transactions for the logged-in user
    if (!user) return;

    const studentsQuery = query(
      collection(db, 'students'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribeStudents = onSnapshot(studentsQuery, (snapshot) => {
      const studentData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Student[];
      setStudents(studentData);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'students'));

    const transactionsQuery = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid),
      orderBy('date', 'desc')
    );
    const unsubscribeTransactions = onSnapshot(transactionsQuery, (snapshot) => {
      const transactionData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Transaction[];
      setTransactions(transactionData);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'transactions'));

    return () => {
      unsubscribeStudents();
      unsubscribeTransactions();
    };
  }, [user]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      localStorage.setItem('loginTimestamp', Date.now().toString());
      localStorage.setItem('lastActivity', Date.now().toString());
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem('loginTimestamp');
    localStorage.removeItem('lastActivity');
  };

  const generateAccountNumber = () => {
    return 'ACC-' + Math.floor(100000 + Math.random() * 900000);
  };

  const addStudent = async (data: Omit<Student, 'id' | 'createdAt' | 'accountNumber' | 'savingsBalance' | 'currentBalance'>) => {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const newStudent = {
      ...data,
      userId: auth.currentUser.uid,
      accountNumber: generateAccountNumber(),
      savingsBalance: 0,
      currentBalance: 0,
      dailyWithdrawLimit: (data as any).dailyWithdrawLimit || 0,
      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(collection(db, 'students'), newStudent);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'students');
      throw error;
    }
  };

  const updateStudent = async (id: string, data: Partial<Student>) => {
    try {
      await updateDoc(doc(db, 'students', id), data);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `students/${id}`);
      throw error;
    }
  };

  const deleteStudent = async (id: string) => {
    try {
      // Delete student document
      await deleteDoc(doc(db, 'students', id));
      
      // Delete all transactions for this student
      const q = query(collection(db, 'transactions'), where('studentId', '==', id));
      const querySnapshot = await getDocs(q);
      const batch = writeBatch(db);
      querySnapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `students/${id}`);
      throw error;
    }
  };

  const handleTransaction = async (
    type: 'deposit' | 'withdraw' | 'edit', 
    amount: number, 
    studentId: string, 
    accountType: 'savings' | 'current',
    note?: string, 
    editingTx?: Transaction
  ) => {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const balanceField = accountType === 'savings' ? 'savingsBalance' : 'currentBalance';
    const currentAccountBalance = student[balanceField] || 0;

    if (type === 'withdraw') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const todayWithdrawals = transactions
        .filter(tx => 
          tx.studentId === studentId && 
          tx.type === 'withdraw' && 
          tx.date && 
          typeof tx.date.toDate === 'function' &&
          tx.date.toDate() >= today
        )
        .reduce((sum, tx) => sum + tx.amount, 0);

      const limit = student.dailyWithdrawLimit || 0;
      if (limit > 0 && (todayWithdrawals + amount) > limit) {
        throw new Error(`Daily withdraw limit reached. Today's total: RS. ${todayWithdrawals.toLocaleString()}. Limit: RS. ${limit.toLocaleString()}.`);
      }
    }

    if (type === 'edit' && editingTx) {
      // Revert old transaction effect on the original account type
      const oldBalanceField = editingTx.accountType === 'savings' ? 'savingsBalance' : 'currentBalance';
      let oldAccountBalance = student[oldBalanceField] || 0;
      
      let revertedBalance = editingTx.type === 'deposit'
        ? oldAccountBalance - editingTx.amount
        : oldAccountBalance + editingTx.amount;

      try {
        const batch = writeBatch(db);
        
        // If account type changed, we need to update both balances
        if (editingTx.accountType !== accountType) {
          batch.update(doc(db, 'students', student.id), { 
            [oldBalanceField]: revertedBalance,
            [balanceField]: editingTx.type === 'deposit' ? student[balanceField] + amount : student[balanceField] - amount
          });
        } else {
          // Same account type, just apply new amount to the reverted balance
          const newBalance = editingTx.type === 'deposit' ? revertedBalance + amount : revertedBalance - amount;
          batch.update(doc(db, 'students', student.id), { [balanceField]: newBalance });
        }

        batch.update(doc(db, 'transactions', editingTx.id), {
          amount: amount,
          accountType: accountType,
          description: note,
          remainingBalance: accountType === 'savings' 
            ? (editingTx.accountType === 'savings' ? (editingTx.type === 'deposit' ? revertedBalance + amount : revertedBalance - amount) : (editingTx.type === 'deposit' ? (student.savingsBalance || 0) + amount : (student.savingsBalance || 0) - amount))
            : (editingTx.accountType === 'current' ? (editingTx.type === 'deposit' ? revertedBalance + amount : revertedBalance - amount) : (editingTx.type === 'deposit' ? (student.currentBalance || 0) + amount : (student.currentBalance || 0) - amount)),
          date: serverTimestamp()
        });
        
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `transactions/${editingTx.id}`);
        throw error;
      }
      return;
    }

    const newBalance = type === 'deposit' 
      ? currentAccountBalance + amount 
      : currentAccountBalance - amount;

    try {
      const batch = writeBatch(db);
      
      // Update student balance
      batch.update(doc(db, 'students', student.id), { [balanceField]: newBalance });
      
      // Add transaction record
      const newTxRef = doc(collection(db, 'transactions'));
      batch.set(newTxRef, {
        studentId: student.id,
        userId: auth.currentUser.uid,
        type: type,
        accountType: accountType,
        amount: amount,
        date: serverTimestamp(),
        remainingBalance: newBalance,
        description: note || (type === 'deposit' ? 'Deposit' : 'Withdrawal')
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'transactions');
      throw error;
    }
  };

  const handleBackup = () => {
    const backupData = {
      students,
      transactions,
      exportedAt: new Date().toISOString(),
      version: '1.0'
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger_backup_${format(new Date(), 'yyyy-MM-dd_HHmm')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <AppContext.Provider value={{
      user,
      loading,
      students,
      transactions,
      handleLogin,
      handleLogout,
      addStudent,
      updateStudent,
      deleteStudent,
      handleTransaction,
      handleBackup,
      theme,
      toggleTheme
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
