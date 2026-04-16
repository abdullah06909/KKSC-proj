import React, { useState, useMemo, useRef } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, 
  Pencil, 
  ArrowDown, 
  ArrowUp, 
  Calendar, 
  Download,
  X,
  Trash2,
  TrendingUp,
  TrendingDown,
  FilterX
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { format, isSameDay, parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { cn } from '../lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function StudentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { students, transactions, handleTransaction, updateStudent, deleteStudent } = useApp();
  
  const [showModal, setShowModal] = useState<'deposit' | 'withdraw' | null>(null);
  const modalFormRef = useRef<HTMLDivElement | null>(null);
  const [accountType, setAccountType] = useState<'savings' | 'current'>('savings');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingLimit, setIsEditingLimit] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLimit, setNewLimit] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const startDateRef = React.useRef<HTMLInputElement>(null);
  const endDateRef = React.useRef<HTMLInputElement>(null);

  const student = students.find(s => s.id === id);
  const studentTransactions = useMemo(() => {
    return transactions
      .filter(t => t.studentId === id)
      .filter(t => {
        if (!startDate && !endDate) return true;
        if (!t.date || typeof t.date.toDate !== 'function') return false;
        
        const txDateStr = format(t.date.toDate(), 'yyyy-MM-dd');
        
        if (startDate && endDate) {
          return txDateStr >= startDate && txDateStr <= endDate;
        }
        if (startDate) {
          return txDateStr >= startDate;
        }
        if (endDate) {
          return txDateStr <= endDate;
        }
        return true;
      });
  }, [id, transactions, startDate, endDate]);

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-slate-500 mb-4">Student not found</p>
        <button onClick={() => navigate('/students')} className="text-blue-600 font-bold">Go back to list</button>
      </div>
    );
  }

  const handleBackup = () => {
    // ... existing backup logic if any, but we are in StudentDetail
  };

  const onTransaction = async () => {
    if (!showModal || !amount) return;
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return;

    const type = showModal;
    const currentAmount = val;
    const currentNote = note;
    const currentAccountType = accountType;

    // Close modal immediately for "instant" feel
    setShowModal(null);
    setAmount('');
    setNote('');

    try {
      await handleTransaction(type, currentAmount, student.id, currentAccountType, currentNote);
    } catch (error: any) {
      alert(error.message || "Transaction failed");
    }
  };

  const onUpdateName = async () => {
    if (!student || !newName.trim()) return;
    setIsSubmitting(true);
    try {
      await updateStudent(student.id, { name: newName.trim() });
      setIsEditingName(false);
    } catch (error) {
      alert("Failed to update name");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onUpdateLimit = async () => {
    if (!student) return;
    setIsSubmitting(true);
    try {
      await updateStudent(student.id, { dailyWithdrawLimit: Number(newLimit) || 0 });
      setIsEditingLimit(false);
    } catch (error) {
      alert("Failed to update limit");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onDeleteStudent = async () => {
    if (!student) return;
    setIsSubmitting(true);
    try {
      await deleteStudent(student.id);
      navigate('/students');
    } catch (error) {
      alert("Failed to delete student");
    } finally {
      setIsSubmitting(false);
    }
  };

  const downloadPDF = () => {
    if (!student) return;
    
    const doc = new jsPDF();
    
    // Add Header
    doc.setFontSize(20);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text('Student Transaction Report', 14, 22);
    
    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(`Student: ${student.name}`, 14, 32);
    doc.text(`Class: ${student.class} - ${student.section}`, 14, 38);
    doc.text(`Account: ${student.accountNumber}`, 14, 44);
    let dateRangeText = `Date: ${format(new Date(), 'PPP')}`;
    if (startDate || endDate) {
      const start = startDate ? format(parseISO(startDate), 'dd MMM yyyy') : '...';
      const end = endDate ? format(parseISO(endDate), 'dd MMM yyyy') : '...';
      dateRangeText = `Period: ${start} to ${end}`;
    }
    doc.text(dateRangeText, 14, 50);
    
    // Summary
    const totalBalance = student.savingsBalance + student.currentBalance;
    const balanceText = totalBalance > 0 ? `Total I Will Give: RS. ${totalBalance.toLocaleString()}` : `Total I Will Receive: RS. ${Math.abs(totalBalance).toLocaleString()}`;
    doc.setFontSize(14);
    if (totalBalance > 0) {
      doc.setTextColor(5, 150, 105); // emerald-600
    } else {
      doc.setTextColor(220, 38, 38); // red-600
    }
    doc.text(balanceText, 14, 54);
    
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Savings: RS. ${student.savingsBalance.toLocaleString()} | Current: RS. ${student.currentBalance.toLocaleString()}`, 14, 60);

    // Table
    const tableData = studentTransactions.map(tx => [
      tx.date && typeof tx.date.toDate === 'function' ? format(tx.date.toDate(), 'dd MMM yyyy, hh:mm a') : 'N/A',
      `${tx.accountType.toUpperCase()} - ${tx.description || (tx.type === 'deposit' ? 'I TOOK' : 'I GAVE')}`,
      tx.type === 'deposit' ? `+RS. ${tx.amount.toLocaleString()}` : '-',
      tx.type === 'withdraw' ? `-RS. ${tx.amount.toLocaleString()}` : '-',
      `RS. ${tx.remainingBalance.toLocaleString()}`
    ]);

    autoTable(doc, {
      startY: 68,
      head: [['Date', 'Details', 'Received', 'Aapne Diye', 'Balance']],
      body: tableData,
      headStyles: { fillColor: [30, 41, 59] }, // slate-800
      alternateRowStyles: { fillColor: [248, 250, 252] }, // slate-50
    });

    doc.save(`${student.name.replace(/\s+/g, '_')}_Ledger.pdf`);
  };

  // In ledger apps:
  // "I will receive" (Red/Orange) usually means the other person owes us.
  // "I will give" (Green) usually means we owe the other person.
  // Let's assume positive balance = student owes us (I will receive).
  // Negative balance = we owe student (I will give).
  // But wait, in a school ledger, usually student deposits money (positive balance).
  // So positive balance = student has money with us. "I will give" back to them.
  // Let's stick to the image's color scheme.
  // Image shows "I will receive" in Red/Orange.
  
  const totalBalance = student.savingsBalance + student.currentBalance;
  const isGiving = totalBalance > 0;
  const isReceiving = totalBalance < 0;

  const today = startOfDay(new Date());
  const todayWithdrawals = transactions
    .filter(t => t.studentId === id && t.type === 'withdraw' && t.date && typeof t.date.toDate === 'function' && t.date.toDate() >= today)
    .reduce((sum, t) => sum + t.amount, 0);
  
  const remainingLimit = student.dailyWithdrawLimit > 0 ? Math.max(0, student.dailyWithdrawLimit - todayWithdrawals) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/students')}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-slate-600 dark:text-slate-400" />
          </button>
          <div className="flex items-center gap-2">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{student.name}</h1>
                <button 
                  onClick={() => {
                    setNewName(student.name);
                    setIsEditingName(true);
                  }}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors"
                >
                  <Pencil className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                </button>
                <button 
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors group"
                  title="Delete Student"
                >
                  <Trash2 className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-red-600 dark:group-hover:text-red-400" />
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded font-bold uppercase">{student.class}</span>
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-bold uppercase">{student.section}</span>
                <span>•</span>
                <span>Roll: {student.rollNumber}</span>
                <span>•</span>
                <div className="flex items-center gap-1">
                  <span className="text-blue-600 dark:text-blue-400 font-bold">Limit: RS. {student.dailyWithdrawLimit?.toLocaleString() || '0'}</span>
                  <button 
                    onClick={() => {
                      setNewLimit(student.dailyWithdrawLimit?.toString() || '0');
                      setIsEditingLimit(true);
                    }}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors"
                  >
                    <Pencil className="w-3 h-3 text-slate-400" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowModal('deposit')}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold shadow-md hover:bg-emerald-700 transition-all"
          >
            <ArrowDown className="w-4 h-4" />
            <span>I TOOK</span>
          </button>
          <button 
            onClick={() => setShowModal('withdraw')}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg font-bold shadow-md hover:bg-red-700 transition-all"
          >
            <ArrowUp className="w-4 h-4" />
            <span>I GAVE</span>
          </button>
        </div>
      </div>

      {/* Balance Card */}
      {student.dailyWithdrawLimit > 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-800 rounded-xl flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Daily Withdraw Limit Status</p>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                Used: <span className="text-red-600">RS. {todayWithdrawals.toLocaleString()}</span> / Limit: <span className="text-blue-600">RS. {student.dailyWithdrawLimit.toLocaleString()}</span>
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Remaining Today</p>
            <p className="text-lg font-black text-emerald-600">RS. {remainingLimit?.toLocaleString()}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Savings Account</h3>
            <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">I will give</p>
              <p className={cn(
                "text-2xl font-black",
                student.savingsBalance > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-slate-200 dark:text-slate-800"
              )}>
                Rs. {student.savingsBalance > 0 ? student.savingsBalance.toLocaleString() : '0'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">I will receive</p>
              <p className={cn(
                "text-2xl font-black",
                student.savingsBalance < 0 ? "text-red-600 dark:text-red-400" : "text-slate-200 dark:text-slate-800"
              )}>
                Rs. {student.savingsBalance < 0 ? Math.abs(student.savingsBalance).toLocaleString() : '0'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Current Account</h3>
            <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 rounded-xl flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">I will give</p>
              <p className={cn(
                "text-2xl font-black",
                student.currentBalance > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-slate-200 dark:text-slate-800"
              )}>
                Rs. {student.currentBalance > 0 ? student.currentBalance.toLocaleString() : '0'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">I will receive</p>
              <p className={cn(
                "text-2xl font-black",
                student.currentBalance < 0 ? "text-red-600 dark:text-red-400" : "text-slate-200 dark:text-slate-800"
              )}>
                Rs. {student.currentBalance < 0 ? Math.abs(student.currentBalance).toLocaleString() : '0'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm w-fit">
          <div className="relative">
            <input 
              type="date" 
              ref={startDateRef}
              className="sr-only"
              onChange={(e) => setStartDate(e.target.value)}
              value={startDate || ''}
            />
            <button 
              onClick={() => startDateRef.current?.showPicker()}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-xl transition-colors",
                startDate 
                  ? "bg-blue-600 text-white" 
                  : "text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
              )}
            >
              <Calendar className="w-4 h-4" />
              <span className="text-xs font-bold">
                {startDate ? format(parseISO(startDate), 'MMM dd, yyyy') : 'Start Date'}
              </span>
            </button>
          </div>
          
          <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
          
          <div className="relative">
            <input 
              type="date" 
              ref={endDateRef}
              className="sr-only"
              onChange={(e) => setEndDate(e.target.value)}
              value={endDate || ''}
            />
            <button 
              onClick={() => endDateRef.current?.showPicker()}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-xl transition-colors",
                endDate 
                  ? "bg-blue-600 text-white" 
                  : "text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
              )}
            >
              <Calendar className="w-4 h-4" />
              <span className="text-xs font-bold">
                {endDate ? format(parseISO(endDate), 'MMM dd, yyyy') : 'End Date'}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {(startDate || endDate) && (
            <button 
              onClick={() => {
                setStartDate(null);
                setEndDate(null);
              }}
              className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
              title="Clear Filter"
            >
              <FilterX className="w-5 h-5" />
            </button>
          )}
          <button 
            onClick={downloadPDF}
            className="flex items-center gap-2 px-6 py-3 border border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400 rounded-xl font-bold hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
          >
            <Download className="w-5 h-5" />
            <span className="hidden sm:inline text-sm">DOWNLOAD PDF</span>
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-slate-400 dark:text-slate-500 text-sm font-medium border-b border-slate-100 dark:border-slate-800">
                <th className="px-8 py-4">Date</th>
                <th className="px-8 py-4">Details</th>
                <th className="px-8 py-4 text-center">Received</th>
                <th className="px-8 py-4 text-center">Aapne Diye</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
              {studentTransactions.map(tx => (
                <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-8 py-6">
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-white uppercase">
                        {tx.date && typeof tx.date.toDate === 'function' ? format(tx.date.toDate(), 'd MMM yyyy') : '...'}
                      </p>
                      <div className="flex items-center gap-3">
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          {tx.date && typeof tx.date.toDate === 'function' ? format(tx.date.toDate(), 'h:mm a') : ''}
                        </p>
                        <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400">
                          {tx.accountType}
                        </span>
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold",
                          tx.remainingBalance > 0 ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400" : tx.remainingBalance < 0 ? "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400" : "bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        )}>
                          Bal. Rs. {Math.abs(tx.remainingBalance).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <p className="text-sm text-slate-500 dark:text-slate-400">{tx.description || '-'}</p>
                  </td>
                  <td className="px-8 py-6 text-center">
                    {tx.type === 'deposit' && (
                      <p className="text-emerald-600 dark:text-emerald-400 font-bold">Rs. {tx.amount.toLocaleString()}</p>
                    )}
                  </td>
                  <td className="px-8 py-6 text-center">
                    {tx.type === 'withdraw' && (
                      <p className="text-red-600 dark:text-red-400 font-bold">Rs. {tx.amount.toLocaleString()}</p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {studentTransactions.length === 0 && (
          <div className="p-20 text-center">
            <p className="text-slate-400 dark:text-slate-600">No transactions recorded yet.</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              ref={modalFormRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              onClick={() => setShowDeleteConfirm(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 10 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden p-8 text-center"
            >
              <div className="w-20 h-20 bg-red-100 dark:bg-red-900/40 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 className="w-10 h-10 text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Delete Student?</h2>
              <p className="text-slate-500 dark:text-slate-400 mb-8">
                Are you sure you want to delete <strong>{student.name}</strong>? This action will also delete all their transaction history and cannot be undone.
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                >
                  Cancel
                </button>
                <button 
                  disabled={isSubmitting}
                  onClick={onDeleteStudent}
                  className="flex-1 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl shadow-lg shadow-red-100 dark:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Delete"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Limit Modal */}
      <AnimatePresence>
        {isEditingLimit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              onClick={() => setIsEditingLimit(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 10 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Edit Daily Withdraw Limit</h2>
                <button onClick={() => setIsEditingLimit(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Daily Limit (RS.)</label>
                  <input 
                    type="number" 
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    value={newLimit}
                    onChange={(e) => setNewLimit(e.target.value)}
                    placeholder="0 for no limit"
                    autoFocus
                  />
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 ml-1 italic">Set to 0 to disable daily limit</p>
                </div>
                <button 
                  disabled={isSubmitting}
                  onClick={onUpdateLimit}
                  className={cn(
                    "w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2",
                    isSubmitting && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {isSubmitting ? <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Save Limit"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Name Modal */}
      <AnimatePresence>
        {isEditingName && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              onClick={() => setIsEditingName(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 10 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Edit Student Name</h2>
                <button onClick={() => setIsEditingName(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">New Name</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    autoFocus
                  />
                </div>
                <button 
                  disabled={isSubmitting || !newName.trim()}
                  onClick={onUpdateName}
                  className={cn(
                    "w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2",
                    (isSubmitting || !newName.trim()) && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {isSubmitting ? <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Save Changes"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              onClick={() => setShowModal(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 10 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className={cn(
                "p-6 text-white flex items-center justify-between",
                showModal === 'deposit' ? "bg-emerald-600" : "bg-red-600"
              )}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    {showModal === 'deposit' ? <TrendingUp className="w-6 h-6" /> : <TrendingDown className="w-6 h-6" />}
                  </div>
                  <h2 className="text-xl font-bold capitalize">{showModal === 'deposit' ? 'I TOOK' : 'I GAVE'}</h2>
                </div>
                <button onClick={() => setShowModal(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); onTransaction(); }} className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Account Type</label>
                  <div className="grid grid-cols-2 gap-4">
                    <button 
                      type="button"
                      onClick={() => setAccountType('savings')}
                      className={cn(
                        "py-3 rounded-xl font-bold transition-all border-2",
                        accountType === 'savings' 
                          ? "bg-blue-50 border-blue-600 text-blue-600 dark:bg-blue-900/20 dark:border-blue-400 dark:text-blue-400" 
                          : "bg-slate-50 border-slate-100 text-slate-400 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-500"
                      )}
                    >
                      Savings
                    </button>
                    <button 
                      type="button"
                      onClick={() => setAccountType('current')}
                      className={cn(
                        "py-3 rounded-xl font-bold transition-all border-2",
                        accountType === 'current' 
                          ? "bg-purple-50 border-purple-600 text-purple-600 dark:bg-purple-900/20 dark:border-purple-400 dark:text-purple-400" 
                          : "bg-slate-50 border-slate-100 text-slate-400 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-500"
                      )}
                    >
                      Current
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Amount (RS.)</label>
                  <input 
                    autoFocus
                    type="number" 
                    placeholder="0.00" 
                    className="w-full text-4xl font-black bg-slate-50 dark:bg-slate-800 border-none text-slate-900 dark:text-white rounded-2xl py-6 px-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Note (Optional)</label>
                  <textarea 
                    placeholder="What is this for?" 
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all h-24 resize-none"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                <button 
                  type="submit"
                  disabled={isSubmitting || !amount}
                  className={cn(
                    "w-full py-4 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2",
                    showModal === 'deposit' ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100" : "bg-red-600 hover:bg-red-700 shadow-red-100",
                    (isSubmitting || !amount) && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {isSubmitting ? (
                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      Confirm {showModal === 'deposit' ? 'Deposit' : 'Withdrawal'}
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
