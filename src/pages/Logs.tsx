import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  History, 
  Search, 
  TrendingUp, 
  TrendingDown, 
  CreditCard,
  X,
  ArrowUpCircle,
  ArrowDownCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { Transaction } from '../types';

export default function Logs() {
  const { transactions, students, handleTransaction } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [accountType, setAccountType] = useState<'savings' | 'current'>('savings');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      const student = students.find(s => s.id === tx.studentId);
      return (
        student?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student?.accountNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tx.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [transactions, students, searchQuery]);

  const onUpdateTransaction = async () => {
    if (!editingTx || !amount) return;
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return;

    const txToEdit = editingTx;
    const currentAmount = val;
    const currentNote = note;
    const currentAccountType = accountType;

    // Close modal immediately
    setEditingTx(null);
    setAmount('');
    setNote('');

    try {
      await handleTransaction('edit', currentAmount, txToEdit.studentId, currentAccountType, currentNote, txToEdit);
    } catch (error: any) {
      alert(error.message || "Update failed");
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6"
    >
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Transaction History</h1>
      
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
        <input 
          type="text" 
          placeholder="Search by student name, account or description..." 
          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none shadow-sm transition-all"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Account</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Remaining</th>
                <th className="px-6 py-4">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTransactions.map(tx => {
                const student = students.find(s => s.id === tx.studentId);
                return (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {tx.date && typeof tx.date.toDate === 'function' ? format(tx.date.toDate(), 'MMM dd, yyyy') : '...'}
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">
                        {tx.date && typeof tx.date.toDate === 'function' ? format(tx.date.toDate(), 'hh:mm a') : ''}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{student?.name || 'Unknown'}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">{student?.accountNumber}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400">
                        {tx.accountType}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                        tx.type === 'deposit' ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400" : "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400"
                      )}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className={cn(
                        "text-sm font-bold",
                        tx.type === 'deposit' ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                      )}>
                        {tx.type === 'deposit' ? '+' : '-'}RS. {tx.amount.toLocaleString()}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">RS. {tx.remainingBalance.toLocaleString()}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs truncate">{tx.description}</p>
                        <button 
                          onClick={() => {
                            setEditingTx(tx);
                            setAccountType(tx.accountType);
                            setAmount(tx.amount.toString());
                            setNote(tx.description || '');
                          }}
                          className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg transition-colors"
                          title="Edit Transaction"
                        >
                          <CreditCard className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredTransactions.length === 0 && (
          <div className="p-20 text-center">
            <History className="w-16 h-16 text-slate-200 dark:text-slate-800 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400">No transaction records found.</p>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingTx && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              onClick={() => setEditingTx(null)}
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
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/40 rounded-xl flex items-center justify-center">
                    <CreditCard className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Edit Transaction</h2>
                </div>
                <button onClick={() => setEditingTx(null)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Original Type</p>
                    <div className="flex items-center gap-2">
                      {editingTx.type === 'deposit' ? <ArrowUpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <ArrowDownCircle className="w-4 h-4 text-red-600 dark:text-red-400" />}
                      <span className={cn("font-bold capitalize", editingTx.type === 'deposit' ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
                        {editingTx.type}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Student</p>
                    <p className="font-bold text-slate-900 dark:text-white">{students.find(s => s.id === editingTx.studentId)?.name}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Account Type</label>
                  <div className="grid grid-cols-2 gap-4">
                    <button 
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
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">New Amount (RS.)</label>
                  <input 
                    type="number" 
                    className="w-full text-4xl font-black bg-slate-50 dark:bg-slate-800 border-none text-slate-900 dark:text-white rounded-2xl py-6 px-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Update Note</label>
                  <textarea 
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all h-24 resize-none"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                <button 
                  disabled={isSubmitting || !amount}
                  onClick={onUpdateTransaction}
                  className={cn(
                    "w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-100 dark:shadow-none transition-all flex items-center justify-center gap-2",
                    (isSubmitting || !amount) && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {isSubmitting ? (
                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : "Update Transaction"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
