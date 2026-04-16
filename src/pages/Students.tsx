import React, { useState, useMemo, useRef } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Plus, 
  Search, 
  ChevronRight, 
  User as UserIcon,
  X,
  BookOpen,
  Hash
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function Students() {
  const { students, addStudent } = useApp();
  const [filters, setFilters] = useState({
    name: '',
    class: '',
    section: '',
    roll: ''
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const addFormRef = useRef<HTMLFormElement | null>(null);
  const navigate = useNavigate();

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const nameMatch = !filters.name || s.name?.toLowerCase().includes(filters.name.toLowerCase());
      const classMatch = !filters.class || s.class?.toLowerCase().includes(filters.class.toLowerCase());
      const sectionMatch = !filters.section || s.section?.toLowerCase().includes(filters.section.toLowerCase());
      const rollMatch = !filters.roll || s.rollNumber?.toLowerCase().includes(filters.roll.toLowerCase());
      
      return nameMatch && classMatch && sectionMatch && rollMatch;
    });
  }, [students, filters]);

  const onAddStudent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(e.currentTarget);
    setIsSubmitting(true);

    // Optimistic UI: Add student immediately
    const tempId = 'temp-' + Date.now();
    const optimisticStudent = {
      id: tempId,
      name: formData.get('name') as string,
      class: formData.get('class') as string,
      section: formData.get('section') as string,
      rollNumber: formData.get('rollNumber') as string,
      dailyWithdrawLimit: Number(formData.get('dailyWithdrawLimit')) || 0,
      accountNumber: 'PENDING',
      savingsBalance: 0,
      currentBalance: 0,
      createdAt: new Date(),
    };

    // Add to UI
    setShowAddModal(false);
    // If you want to show immediately, you can add to students state here if you manage it locally
    // Otherwise, Firestore snapshot will update soon

    try {
      await addStudent({
        name: optimisticStudent.name,
        class: optimisticStudent.class,
        section: optimisticStudent.section,
        rollNumber: optimisticStudent.rollNumber,
        dailyWithdrawLimit: optimisticStudent.dailyWithdrawLimit,
      });
      // Firestore snapshot will update the UI with the real student
    } catch (error) {
      alert("Failed to add student");
      // Optionally, remove the optimistic student from UI if you added it
    } finally {
      setIsSubmitting(false);
    }
  };

  const totals = useMemo(() => {
    const give = students.reduce((acc, s) => {
      const sGive = (s.savingsBalance > 0 ? s.savingsBalance : 0) + (s.currentBalance > 0 ? s.currentBalance : 0);
      return acc + sGive;
    }, 0);
    const receive = students.reduce((acc, s) => {
      const sReceive = (s.savingsBalance < 0 ? Math.abs(s.savingsBalance) : 0) + (s.currentBalance < 0 ? Math.abs(s.currentBalance) : 0);
      return acc + sReceive;
    }, 0);
    return { give, receive };
  }, [students]);

  // Hotkey: Submit Add Student form with Enter if modal is open and a field is focused
  useHotkeys('enter', (e) => {
    if (showAddModal && addFormRef.current && document.activeElement && addFormRef.current.contains(document.activeElement)) {
      e.preventDefault();
      if (!isSubmitting) {
        addFormRef.current.requestSubmit();
      }
    }
  }, [showAddModal, isSubmitting]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Students</h1>
        <button 
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-blue-100 dark:shadow-none transition-all"
        >
          <Plus className="w-5 h-5" />
          Add New Student
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Total I Will Give</p>
          <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">RS. {totals.give.toLocaleString()}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Total I Will Receive</p>
          <p className="text-lg font-black text-red-600 dark:text-red-400">RS. {totals.receive.toLocaleString()}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-slate-900 dark:text-white mb-2">
          <Search className="w-5 h-5 text-blue-600" />
          <h2 className="font-bold">Filters</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Name</label>
            <input 
              type="text" 
              placeholder="Search by name..." 
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
              value={filters.name}
              onChange={(e) => setFilters(prev => ({ ...prev, name: e.target.value }))}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Class</label>
            <input 
              type="text" 
              placeholder="Filter by class..." 
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
              value={filters.class}
              onChange={(e) => setFilters(prev => ({ ...prev, class: e.target.value }))}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Section</label>
            <input 
              type="text" 
              placeholder="Filter by section..." 
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
              value={filters.section}
              onChange={(e) => setFilters(prev => ({ ...prev, section: e.target.value }))}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Roll No.</label>
            <input 
              type="text" 
              placeholder="Filter by roll..." 
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
              value={filters.roll}
              onChange={(e) => setFilters(prev => ({ ...prev, roll: e.target.value }))}
            />
          </div>
        </div>
        {(filters.name || filters.class || filters.section || filters.roll) && (
          <button 
            onClick={() => setFilters({ name: '', class: '', section: '', roll: '' })}
            className="text-xs text-red-600 dark:text-red-400 font-bold hover:underline flex items-center gap-1"
          >
            <X className="w-3 h-3" />
            Clear All Filters
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredStudents.map(student => (
            <div 
              key={student.id} 
              onClick={() => navigate(`/students/${student.id}`)}
              className="p-4 sm:p-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all cursor-pointer group flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 transition-colors shrink-0">
                  <UserIcon className="w-6 h-6 text-slate-600 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 dark:text-white truncate">{student.name}</h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded font-bold uppercase">{student.class}</span>
                    <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-bold uppercase">{student.section}</span>
                    <span>•</span>
                    <span>Roll: {student.rollNumber}</span>
                    <span className="hidden sm:inline">•</span>
                    <span className="hidden sm:inline font-mono text-slate-400 dark:text-slate-500">{student.accountNumber}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-6 shrink-0">
                <div className="text-right hidden sm:block">
                  <div className="flex gap-4">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Savings</p>
                      <p className={cn(
                        "text-sm font-black",
                        student.savingsBalance > 0 ? "text-emerald-600 dark:text-emerald-400" : student.savingsBalance < 0 ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-white"
                      )}>
                        RS. {Math.abs(student.savingsBalance).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Current</p>
                      <p className={cn(
                        "text-sm font-black",
                        student.currentBalance > 0 ? "text-emerald-600 dark:text-emerald-400" : student.currentBalance < 0 ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-white"
                      )}>
                        RS. {Math.abs(student.currentBalance).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-right sm:hidden">
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">Total</p>
                  <p className={cn(
                    "text-sm font-black",
                    (student.savingsBalance + student.currentBalance) > 0 ? "text-emerald-600 dark:text-emerald-400" : (student.savingsBalance + student.currentBalance) < 0 ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-white"
                  )}>
                    RS. {Math.abs(student.savingsBalance + student.currentBalance).toLocaleString()}
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 transition-colors" />
              </div>
            </div>
          ))}
        </div>

        {filteredStudents.length === 0 && (
          <div className="text-center py-20">
            <Users className="w-16 h-16 text-slate-200 dark:text-slate-800 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-400 text-lg">No students found.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 10 }}
              transition={{ duration: 0.15, type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Add New Student</h2>
                <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                </button>
              </div>
              <form onSubmit={onAddStudent} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Full Name</label>
                  <div className="relative">
                    <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                    <input required name="name" type="text" placeholder="John Doe" className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Class</label>
                  <div className="relative">
                    <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                    <input required name="class" type="text" placeholder="9th" className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Section</label>
                    <div className="relative">
                      <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                      <input required name="section" type="text" placeholder="10-A" className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Roll Number</label>
                    <div className="relative">
                      <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                      <input required name="rollNumber" type="text" placeholder="12345" className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase ml-1">Daily Withdraw Limit (RS.)</label>
                  <div className="relative">
                    <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                    <input name="dailyWithdrawLimit" type="number" placeholder="0 (No Limit)" className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                  </div>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 ml-1 italic">Set to 0 for no limit</p>
                </div>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className={cn(
                    "w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-100 dark:shadow-none transition-all mt-4 flex items-center justify-center gap-2",
                    isSubmitting && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
