import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  CreditCard, 
  History, 
  Plus, 
  TrendingUp, 
  TrendingDown 
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user, students, transactions, handleBackup } = useApp();

  const stats = useMemo(() => {
    const totalSavingsGive = students.reduce((acc, s) => s.savingsBalance > 0 ? acc + s.savingsBalance : acc, 0);
    const totalSavingsReceive = students.reduce((acc, s) => s.savingsBalance < 0 ? acc + Math.abs(s.savingsBalance) : acc, 0);
    const totalCurrentGive = students.reduce((acc, s) => s.currentBalance > 0 ? acc + s.currentBalance : acc, 0);
    const totalCurrentReceive = students.reduce((acc, s) => s.currentBalance < 0 ? acc + Math.abs(s.currentBalance) : acc, 0);
    
    const totalWillGive = totalSavingsGive + totalCurrentGive;
    const totalWillReceive = totalSavingsReceive + totalCurrentReceive;
    const totalStudents = students.length;
    const recentTransactions = transactions.slice(0, 5);
    return { totalWillGive, totalWillReceive, totalStudents, recentTransactions, totalSavingsGive, totalSavingsReceive, totalCurrentGive, totalCurrentReceive };
  }, [students, transactions]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-8"
    >
      <header>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back, {user?.displayName?.split(' ')[0]}</h1>
        <p className="text-slate-500 dark:text-slate-400">Here's what's happening with student accounts today.</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard 
          label="Total I Will Give"
          value={`RS. ${stats.totalWillGive.toLocaleString()}`}
          icon={<TrendingDown className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />}
          color="emerald"
        />
        <StatCard 
          label="Total I Will Receive"
          value={`RS. ${stats.totalWillReceive.toLocaleString()}`}
          icon={<TrendingUp className="w-6 h-6 text-red-600 dark:text-red-400" />}
          color="red"
        />
        <StatCard 
          label="Total Students" 
          value={stats.totalStudents.toString()}
          icon={<Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent Transactions</h2>
            <Link to="/logs" className="text-blue-600 dark:text-blue-400 text-sm font-semibold hover:underline">View All</Link>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            {stats.recentTransactions.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.recentTransactions.map(tx => (
                  <TransactionItem key={tx.id} tx={tx} student={students.find(s => s.id === tx.studentId)} />
                ))}
              </div>
            ) : (
              <div className="p-12 text-center">
                <History className="w-12 h-12 text-slate-200 dark:text-slate-700 mx-auto mb-4" />
                <p className="text-slate-500 dark:text-slate-400">No transactions yet.</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Quick Actions</h2>
          <div className="grid grid-cols-1 gap-4">
            <Link 
              to="/students"
              className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-4 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all group"
            >
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/40 rounded-xl flex items-center justify-center group-hover:bg-blue-600 transition-colors">
                <Plus className="w-6 h-6 text-blue-600 dark:text-blue-400 group-hover:text-white" />
              </div>
              <div className="text-left">
                <p className="font-bold text-slate-900 dark:text-white">Add Student</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Create a new account</p>
              </div>
            </Link>
            <button 
              onClick={handleBackup}
              className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-4 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all group w-full"
            >
              <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/40 rounded-xl flex items-center justify-center group-hover:bg-emerald-600 transition-colors">
                <History className="w-6 h-6 text-emerald-600 dark:text-emerald-400 group-hover:text-white" />
              </div>
              <div className="text-left">
                <p className="font-bold text-slate-900 dark:text-white">Backup Data</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Export all records to JSON</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function StatCard({ label, value, icon, color }: { label: string, value: string, icon: React.ReactNode, color: 'blue' | 'purple' | 'emerald' | 'orange' | 'red' }) {
  const colors = {
    blue: "bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800",
    purple: "bg-purple-50 dark:bg-purple-900/20 border-purple-100 dark:border-purple-800",
    emerald: "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800",
    orange: "bg-orange-50 dark:bg-orange-900/20 border-orange-100 dark:border-orange-800",
    red: "bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-800"
  };

  return (
    <div className={cn("p-6 rounded-3xl border shadow-sm", colors[color])}>
      <div className="flex items-center justify-between mb-4">
        <div className="p-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm">{icon}</div>
      </div>
      <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">{label}</p>
      <p className="text-3xl font-black text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}

function TransactionItem({ tx, student }: any) {
  return (
    <div className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
      <div className="flex items-center gap-4">
        <div className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center",
          tx.type === 'deposit' ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400" : "bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400"
        )}>
          {tx.type === 'deposit' ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
        </div>
        <div>
          <p className="font-bold text-slate-900 dark:text-white">{student?.name || 'Unknown'}</p>
          <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
            <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase text-slate-600 dark:text-slate-400">{tx.accountType}</span>
            <span className="font-mono">{student?.accountNumber}</span>
            <span>•</span>
            <span>{tx.date && typeof tx.date.toDate === 'function' ? format(tx.date.toDate(), 'MMM dd, hh:mm a') : '...'}</span>
          </div>
        </div>
      </div>
      <div className="text-right">
        <p className={cn(
          "font-black",
          tx.type === 'deposit' ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
        )}>
          {tx.type === 'deposit' ? '+' : '-'}RS. {tx.amount.toLocaleString()}
        </p>
        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Balance: RS. {tx.remainingBalance.toLocaleString()}</p>
      </div>
    </div>
  );
}
